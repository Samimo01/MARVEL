
# MARVEL - Restauration locale depuis une sauvegarde Production
# Compatible Windows PowerShell 5.1
#
# Destination exclusive :
#   Conteneur : marvel-restore-local
#   Base      : marvel_restore
#   Utilisateur : restore_user
#
# Aucune connexion a Supabase.
# Aucun dump Production temporaire sur disque.
# Une sauvegarde de securite locale est creee dans TEMP
# avant toute modification de la base cible.

$ErrorActionPreference = "Stop"

$Container = "marvel-restore-local"
$TargetDatabase = "marvel_restore"
$TargetUser = "restore_user"
$Remote = "marvel-backup-crypt:"
$ArchivePattern = '^marvel_production_backup_(\d{8})_(\d{6})\.dump$'

$RclonePassword = $null
$RcloneBstr = [IntPtr]::Zero
$PreviousRclonePass = $env:RCLONE_CONFIG_PASS
$HadPreviousRclonePass = Test-Path Env:\RCLONE_CONFIG_PASS

$SafetyFile = Join-Path $env:TEMP (
    "MARVEL_restore_safety_{0}.dump" -f
    (Get-Date -Format "yyyyMMdd_HHmmss")
)

$SafetyCreated = $false
$DestructiveStarted = $false
$RestoreSucceeded = $false
$RollbackSucceeded = $false
$KeepSafetyFile = $false

function Stop-Restore {
    param([string]$Message)
    throw $Message
}

function Start-ProcessInfo {
    param(
        [string]$FileName,
        [string]$Arguments
    )

    $Info = New-Object System.Diagnostics.ProcessStartInfo
    $Info.FileName = $FileName
    $Info.Arguments = $Arguments
    $Info.UseShellExecute = $false
    $Info.CreateNoWindow = $true
    return $Info
}

function Copy-ProcessOutputToFile {
    param(
        [string]$FileName,
        [string]$Arguments,
        [string]$Destination
    )

    $Info = Start-ProcessInfo $FileName $Arguments
    $Info.RedirectStandardOutput = $true
    $Info.RedirectStandardError = $true

    $Process = New-Object System.Diagnostics.Process
    $Process.StartInfo = $Info

    try {
        if (-not $Process.Start()) {
            Stop-Restore "Impossible de demarrer le processus source."
        }

        $ErrorTask = $Process.StandardError.ReadToEndAsync()

        $FileStream = New-Object System.IO.FileStream(
            $Destination,
            [System.IO.FileMode]::CreateNew,
            [System.IO.FileAccess]::Write,
            [System.IO.FileShare]::None
        )

        try {
            $Process.StandardOutput.BaseStream.CopyTo($FileStream)
            $FileStream.Flush()
        }
        finally {
            $FileStream.Dispose()
        }

        $Process.WaitForExit()
        $ErrorText = $ErrorTask.Result

        if ($Process.ExitCode -ne 0) {
            Stop-Restore "Erreur du processus : $ErrorText"
        }

        if ((Get-Item $Destination).Length -eq 0) {
            Stop-Restore "Le fichier de securite est vide."
        }
    }
    finally {
        if ($Process -and -not $Process.HasExited) {
            $Process.Kill()
            $Process.WaitForExit()
        }
        $Process.Dispose()
    }
}

function Copy-FileToProcess {
    param(
        [string]$Source,
        [string]$FileName,
        [string]$Arguments
    )

    $Info = Start-ProcessInfo $FileName $Arguments
    $Info.RedirectStandardInput = $true
    $Info.RedirectStandardError = $true

    $Process = New-Object System.Diagnostics.Process
    $Process.StartInfo = $Info

    try {
        if (-not $Process.Start()) {
            Stop-Restore "Impossible de demarrer la restauration."
        }

        $ErrorTask = $Process.StandardError.ReadToEndAsync()
        $InputStream = $Process.StandardInput.BaseStream
        $FileStream = [System.IO.File]::OpenRead($Source)

        try {
            $FileStream.CopyTo($InputStream)
            $InputStream.Flush()
        }
        finally {
            $FileStream.Dispose()
            $InputStream.Close()
        }

        $Process.WaitForExit()
        $ErrorText = $ErrorTask.Result

        if ($Process.ExitCode -ne 0) {
            Stop-Restore "Erreur de restauration : $ErrorText"
        }
    }
    finally {
        if ($Process -and -not $Process.HasExited) {
            $Process.Kill()
            $Process.WaitForExit()
        }
        $Process.Dispose()
    }
}

function Start-BinaryTransfer {
    param(
        [string]$SourceFile,
        [string]$SourceArguments,
        [string]$TargetFile,
        [string]$TargetArguments,
        [string]$Description
    )

    $SourceInfo = Start-ProcessInfo $SourceFile $SourceArguments
    $SourceInfo.RedirectStandardOutput = $true
    $SourceInfo.RedirectStandardError = $true

    $TargetInfo = Start-ProcessInfo $TargetFile $TargetArguments
    $TargetInfo.RedirectStandardInput = $true
    $TargetInfo.RedirectStandardError = $true

    $SourceProcess = New-Object System.Diagnostics.Process
    $TargetProcess = New-Object System.Diagnostics.Process

    $SourceProcess.StartInfo = $SourceInfo
    $TargetProcess.StartInfo = $TargetInfo

    try {
        if (-not $SourceProcess.Start()) {
            Stop-Restore "Impossible de demarrer rclone."
        }

        $SourceErrorTask = $SourceProcess.StandardError.ReadToEndAsync()

        if (-not $TargetProcess.Start()) {
            Stop-Restore "Impossible de demarrer Docker."
        }

        $TargetErrorTask = $TargetProcess.StandardError.ReadToEndAsync()

        $InputStream = $TargetProcess.StandardInput.BaseStream
        $OutputStream = $SourceProcess.StandardOutput.BaseStream

        $Buffer = New-Object byte[] 65536
        [long]$TotalBytes = 0

        while (($Read = $OutputStream.Read(
            $Buffer, 0, $Buffer.Length
        )) -gt 0) {
            $InputStream.Write($Buffer, 0, $Read)
            $TotalBytes += $Read
        }

        $InputStream.Flush()
        $InputStream.Close()

        $SourceProcess.WaitForExit()
        $TargetProcess.WaitForExit()

        $SourceError = $SourceErrorTask.Result
        $TargetError = $TargetErrorTask.Result

        if ($SourceProcess.ExitCode -ne 0) {
            Stop-Restore "Erreur rclone : $SourceError"
        }

        if ($TargetProcess.ExitCode -ne 0) {
            Stop-Restore "Erreur PostgreSQL : $TargetError"
        }

        if ($TotalBytes -eq 0) {
            Stop-Restore "Le transfert est vide."
        }

        Write-Host "$Description : $TotalBytes octets." -ForegroundColor Green
    }
    finally {
        foreach ($P in @($SourceProcess, $TargetProcess)) {
            try {
                if ($P -and -not $P.HasExited) {
                    $P.Kill()
                    $P.WaitForExit()
                }
            }
            catch {}

            if ($P) {
                $P.Dispose()
            }
        }
    }
}

function Invoke-LocalSql {
    param([string]$Sql)

    $Result = & docker exec $Container psql `
        -X -U $TargetUser -d $TargetDatabase `
        -v ON_ERROR_STOP=1 -Atc $Sql

    if ($LASTEXITCODE -ne 0) {
        Stop-Restore "Echec de la verification PostgreSQL."
    }

    return $Result
}

try {
    Write-Host "`n=== RESTAURATION LOCALE MARVEL ===" -ForegroundColor Cyan

    # 1. Prerequis
    foreach ($Command in @("docker", "rclone")) {
        if (-not (Get-Command $Command -ErrorAction SilentlyContinue)) {
            Stop-Restore "$Command est introuvable."
        }
    }

    # 2. Demander le mot de passe rclone
    Write-Host "`nMot de passe de configuration rclone :" -ForegroundColor Yellow
    $RclonePassword = Read-Host "Mot de passe rclone" -AsSecureString

    $RcloneBstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR(
        $RclonePassword
    )

    $env:RCLONE_CONFIG_PASS = [Runtime.InteropServices.Marshal]::PtrToStringBSTR(
        $RcloneBstr
    )

    # 3. Verifier strictement le conteneur
    $InspectJson = & docker inspect $Container

    if ($LASTEXITCODE -ne 0) {
        Stop-Restore "Conteneur de restauration introuvable."
    }

    $Info = ($InspectJson -join "`n") | ConvertFrom-Json
    $Info = $Info[0]

    if ($Info.Name -ne "/marvel-restore-local") {
        Stop-Restore "Nom de conteneur inattendu."
    }

    if ($Info.Config.Image -ne "postgres:17-alpine") {
        Stop-Restore "Image PostgreSQL inattendue."
    }

    if ($Info.State.Running -ne $true) {
        Stop-Restore "Le conteneur local n'est pas demarre."
    }

    $Port = $Info.NetworkSettings.Ports.'5432/tcp'

    if (-not $Port -or $Port[0].HostIp -ne "127.0.0.1" -or $Port[0].HostPort -ne "5434") {
        Stop-Restore "Le port local ne correspond pas a la configuration attendue."
    }

    $Volume = @($Info.Mounts | Where-Object {
        $_.Name -eq "marvel_restore_data" -and
        $_.Destination -eq "/var/lib/postgresql/data"
    })

    if ($Volume.Count -ne 1) {
        Stop-Restore "Volume de restauration inattendu."
    }

    & docker exec $Container pg_isready -U $TargetUser -d $TargetDatabase

    if ($LASTEXITCODE -ne 0) {
        Stop-Restore "La base locale n'est pas accessible."
    }

    # 4. Lister exclusivement les archives Production
    Write-Host "`nRecherche des sauvegardes Production..." -ForegroundColor Cyan

    $Files = & rclone lsf $Remote --files-only

    if ($LASTEXITCODE -ne 0) {
        Stop-Restore "Impossible de lire le Drive chiffre."
    }

    $Archives = @()

    foreach ($File in $Files) {
        if ($File -match $ArchivePattern) {
            $DateText = $Matches[1] + $Matches[2]

            $Archives += [PSCustomObject]@{
                Name = $File
                Date = [datetime]::ParseExact(
                    $DateText,
                    "yyyyMMddHHmmss",
                    [Globalization.CultureInfo]::InvariantCulture
                )
            }
        }
    }

    $Archives = @($Archives | Sort-Object Date -Descending)

    if ($Archives.Count -eq 0) {
        Stop-Restore "Aucune sauvegarde Production reconnue."
    }

    Write-Host "`n=== SAUVEGARDES DISPONIBLES ===" -ForegroundColor Cyan

    for ($i = 0; $i -lt $Archives.Count; $i++) {
        $Number = $i + 1
        $Date = $Archives[$i].Date.ToString("dd/MM/yyyy HH:mm:ss")
        Write-Host "$Number. $Date - $($Archives[$i].Name)"
    }

    Write-Host "`nLa sauvegarde la plus recente est proposee par defaut." -ForegroundColor Yellow

    $Choice = Read-Host "Numero de la sauvegarde (Entree = 1)"

    if ([string]::IsNullOrWhiteSpace($Choice)) {
        $Choice = "1"
    }

    $SelectedNumber = 0

    if (-not [int]::TryParse($Choice, [ref]$SelectedNumber)) {
        Stop-Restore "Numero invalide."
    }

    if ($SelectedNumber -lt 1 -or $SelectedNumber -gt $Archives.Count) {
        Stop-Restore "Numero hors limites."
    }

    $SelectedArchive = $Archives[$SelectedNumber - 1].Name
    $RemoteFile = $Remote + $SelectedArchive

    Write-Host "`nArchive choisie : $SelectedArchive" -ForegroundColor Green
    Write-Host "Destination : $Container / $TargetDatabase"

    # 5. Verifier l'archive AVANT toute modification
    Write-Host "`n[1/5] Verification de l'archive..." -ForegroundColor Cyan

    Start-BinaryTransfer `
        -SourceFile "rclone" `
        -SourceArguments "cat $RemoteFile" `
        -TargetFile "docker" `
        -TargetArguments "exec -i $Container pg_restore --list" `
        -Description "Lecture de l'archive"

    # 6. Sauvegarde de securite de la base locale
    Write-Host "`n[2/5] Sauvegarde de securite locale..." -ForegroundColor Cyan

        Copy-ProcessOutputToFile `
        -FileName "docker" `
        -Arguments "exec $Container pg_dump -U $TargetUser -d $TargetDatabase -Fc" `
        -Destination $SafetyFile

    $SafetyCreated = $true

    Write-Host "Verification de la sauvegarde de securite..." -ForegroundColor Cyan

    Copy-FileToProcess `
        -Source $SafetyFile `
        -FileName "docker" `
        -Arguments "exec -i $Container pg_restore --list"

    Write-Host "Sauvegarde de securite valide." -ForegroundColor Green

    Write-Host "Sauvegarde locale creee temporairement." -ForegroundColor Green

    # 7. Confirmation explicite
    Write-Host "`nATTENTION : le schema public de la base locale sera remplace." -ForegroundColor Yellow
    Write-Host "Archive : $SelectedArchive"
    Write-Host "Base cible : $TargetDatabase"
    Write-Host "Aucune base distante ne sera modifiee."

    $Confirmation = Read-Host "`nTape RESTORE pour continuer"

    if ($Confirmation -cne "RESTORE") {
        Stop-Restore "Operation annulee par l'utilisateur."
    }

    # 8. Remplacement du schema local
    Write-Host "`n[3/5] Preparation de la base locale..." -ForegroundColor Cyan

    $DestructiveStarted = $true

    & docker exec $Container psql `
        -X -U $TargetUser -d $TargetDatabase `
        -v ON_ERROR_STOP=1 `
        -c "DROP SCHEMA IF EXISTS public CASCADE;"

    if ($LASTEXITCODE -ne 0) {
        Stop-Restore "Impossible de preparer le schema local."
    }

    # 9. Restauration directe depuis le Drive
    Write-Host "`n[4/5] Restauration en cours..." -ForegroundColor Cyan

    Start-BinaryTransfer `
        -SourceFile "rclone" `
        -SourceArguments "cat $RemoteFile" `
        -TargetFile "docker" `
        -TargetArguments "exec -i $Container pg_restore --username=$TargetUser --dbname=$TargetDatabase --no-owner --no-privileges --exit-on-error --single-transaction" `
        -Description "Restauration Production"

    # 10. Verifications
    Write-Host "`n[5/5] Verification de la base restauree..." -ForegroundColor Cyan

    $TableCount = [int](Invoke-LocalSql `
        "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"
    )

    $EnumCount = [int](Invoke-LocalSql `
        "SELECT count(*) FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='public' AND t.typtype='e';"
    )

    $FunctionCount = [int](Invoke-LocalSql `
        "SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.prokind='f';"
    )

    if ($TableCount -lt 1) {
        Stop-Restore "Aucune table trouvee apres restauration."
    }

    & docker exec $Container psql `
        -X -U $TargetUser -d $TargetDatabase `
        -v ON_ERROR_STOP=1 -c "ANALYZE;"

    if ($LASTEXITCODE -ne 0) {
        Stop-Restore "Echec de l'analyse des donnees."
    }

    $EstimatedRows = Invoke-LocalSql `
        "SELECT COALESCE(SUM(n_live_tup),0) FROM pg_stat_user_tables WHERE schemaname='public';"

    Write-Host "`n=== RESULTAT ===" -ForegroundColor Green
    Write-Host "Tables : $TableCount"
    Write-Host "Types ENUM : $EnumCount"
    Write-Host "Fonctions : $FunctionCount"
    Write-Host "Estimation des lignes : $EstimatedRows"
    Write-Host "Archive : $SelectedArchive"

    $RestoreSucceeded = $true

    Write-Host "`n=== RESTAURATION TERMINEE ===" -ForegroundColor Green
}
catch {
    Write-Host "`nERREUR : $($_.Exception.Message)" -ForegroundColor Red

    # Retour a l'etat precedent si une modification a commence
    if ($DestructiveStarted -and $SafetyCreated) {
        Write-Host "`nTentative de retour a l'etat precedent..." -ForegroundColor Yellow

        try {
            & docker exec $Container psql `
                -X -U $TargetUser -d $TargetDatabase `
                -v ON_ERROR_STOP=1 `
                -c "DROP SCHEMA IF EXISTS public CASCADE;"

            if ($LASTEXITCODE -ne 0) {
                Stop-Restore "Impossible de nettoyer avant le retour arriere."
            }

            Copy-FileToProcess `
                -Source $SafetyFile `
                -FileName "docker" `
                -Arguments "exec -i $Container pg_restore --username=$TargetUser --dbname=$TargetDatabase --no-owner --no-privileges --exit-on-error --single-transaction"

            $RollbackTableCount = Invoke-LocalSql `
                "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"

            if ([int]$RollbackTableCount -lt 1) {
                Stop-Restore "Verification du retour arriere echouee : aucune table retrouvee."
            }

            $RollbackSucceeded = $true

            Write-Host "Retour a l'etat precedent verifie." -ForegroundColor Green
            Write-Host "Tables retrouvees : $RollbackTableCount"
        }
        catch {
            $KeepSafetyFile = $true
            Write-Host "ECHEC DU RETOUR ARRIERE : $($_.Exception.Message)" -ForegroundColor Red
            Write-Host "Conserve la sauvegarde locale : $SafetyFile" -ForegroundColor Yellow
        }
    }
}
finally {
    # Restaurer la variable d'environnement precedente
    if ($HadPreviousRclonePass) {
        $env:RCLONE_CONFIG_PASS = $PreviousRclonePass
    }
    else {
        Remove-Item Env:\RCLONE_CONFIG_PASS -ErrorAction SilentlyContinue
    }

    if ($RcloneBstr -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($RcloneBstr)
    }

    if ($RclonePassword) {
        $RclonePassword.Dispose()
    }

    # Supprimer la sauvegarde de securite apres succes ou retour arriere
    if ($SafetyCreated -and -not $KeepSafetyFile) {
        Remove-Item $SafetyFile -Force -ErrorAction SilentlyContinue
    }

    if ($KeepSafetyFile) {
        Write-Host "`nIMPORTANT : conserve le fichier de securite pour recuperation manuelle." -ForegroundColor Red
    }
}

if (-not $RestoreSucceeded) {
    if ($DestructiveStarted -and $SafetyCreated -and -not $RollbackSucceeded) {
        Write-Host "La base peut necessiter une intervention manuelle." -ForegroundColor Red
    }
    exit 1
}

exit 0
