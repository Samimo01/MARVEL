export type GuideLocale = "fr" | "en" | "ar";

export type GuideArticle = {
  introduction: string;
  stepsTitle: string;
  steps: string[];
  noteTitle: string;
  note: string;
};

type LocalizedArticle = Record<GuideLocale, GuideArticle>;

export const GUIDE_ARTICLES: Record<string, LocalizedArticle> = {
  dashboard: {
    fr: {
      introduction: "Le tableau de bord rassemble les indicateurs principaux de l'association. Les blocs affichés peuvent varier selon les rôles attribués au compte.",
      stepsTitle: "Lire le tableau de bord",
      steps: [
        "Commencez par les indicateurs de synthèse : dons financiers, dons en nature, campagnes actives et actions à traiter.",
        "Consultez les graphiques pour suivre l'évolution des dons financiers et la répartition des dons en nature.",
        "Parcourez l'activité récente pour repérer les derniers événements enregistrés et leur statut.",
        "Utilisez les panneaux propres à votre rôle pour accéder rapidement aux campagnes, missions, collectes, articles critiques ou données de trésorerie."
      ],
      noteTitle: "À retenir",
      note: "Les indicateurs sont une synthèse. Ouvrez le module concerné pour consulter les détails et effectuer les opérations autorisées."
    },
    en: {
      introduction: "The dashboard brings together the association's main indicators. The displayed panels may vary according to the roles assigned to the account.",
      stepsTitle: "Using the dashboard",
      steps: [
        "Start with the summary indicators: financial donations, in-kind donations, active campaigns and pending actions.",
        "Review the charts to follow financial donation trends and the distribution of in-kind donations.",
        "Check recent activity to identify the latest recorded events and their statuses.",
        "Use the panels associated with your role to quickly access campaigns, missions, collections, critical stock items or treasury information."
      ],
      noteTitle: "Remember",
      note: "The dashboard is a summary. Open the relevant module to view details and perform the actions allowed by your permissions."
    },
    ar: {
      introduction: "تجمع لوحة التحكم المؤشرات الرئيسية للجمعية. وقد تختلف اللوحات المعروضة حسب الأدوار المسندة إلى الحساب.",
      stepsTitle: "استخدام لوحة التحكم",
      steps: [
        "ابدأ بمؤشرات الملخص: التبرعات المالية، والتبرعات العينية، والحملات النشطة، والإجراءات المعلّقة.",
        "راجع الرسوم البيانية لمتابعة تطور التبرعات المالية وتوزيع التبرعات العينية.",
        "تحقق من النشاط الأخير لمعرفة أحدث الأحداث المسجلة وحالاتها.",
        "استخدم اللوحات المرتبطة بدورك للوصول السريع إلى الحملات والمهام وعمليات الجمع والعناصر الحرجة في المخزون أو معلومات الخزينة."
      ],
      noteTitle: "تذكير",
      note: "توفر لوحة التحكم ملخصًا فقط. افتح الوحدة المعنية لعرض التفاصيل وتنفيذ الإجراءات التي تسمح بها صلاحياتك."
    }
  },
  campaigns: {
    fr: {
      introduction: "Le module Campagnes permet de créer et de suivre les campagnes de collecte de l'association.",
      stepsTitle: "Gérer une campagne",
      steps: [
        "Consultez la liste et repérez le statut de chaque campagne : brouillon, en cours, publiée, terminée, clôturée ou désactivée.",
        "Pour créer une campagne, ouvrez le formulaire et renseignez au minimum son titre, sa description, son objectif et ses dates.",
        "Ouvrez le détail pour consulter l'objectif, le montant collecté, la progression et les dons associés.",
        "Utilisez les actions disponibles pour modifier, publier, clôturer, désactiver ou supprimer une campagne."
      ],
      noteTitle: "Attention",
      note: "La disponibilité des actions dépend du statut de la campagne et de vos permissions. Vérifiez les informations avant toute clôture ou suppression."
    },
    en: {
      introduction: "The Campaigns module lets you create and monitor the association's fundraising campaigns.",
      stepsTitle: "Managing a campaign",
      steps: [
        "Review the list and check each campaign status: draft, in progress, published, completed, closed or inactive.",
        "To create a campaign, open the form and provide at least its title, description, goal and dates.",
        "Open the details to review the goal, collected amount, progress and associated donations.",
        "Use the available actions to edit, publish, close, deactivate or delete a campaign."
      ],
      noteTitle: "Important",
      note: "Available actions depend on the campaign status and your permissions. Check the information before closing or deleting a campaign."
    },
    ar: {
      introduction: "تتيح وحدة الحملات إنشاء حملات جمع التبرعات التابعة للجمعية ومتابعتها.",
      stepsTitle: "إدارة حملة",
      steps: [
        "راجع القائمة وتحقق من حالة كل حملة: مسودة أو قيد التنفيذ أو منشورة أو مكتملة أو مغلقة أو معطلة.",
        "لإنشاء حملة، افتح النموذج وأدخل على الأقل العنوان والوصف والهدف والتواريخ.",
        "افتح التفاصيل لمراجعة الهدف والمبلغ المحصل ونسبة التقدم والتبرعات المرتبطة.",
        "استخدم الإجراءات المتاحة لتعديل الحملة أو نشرها أو إغلاقها أو تعطيلها أو حذفها."
      ],
      noteTitle: "تنبيه",
      note: "تعتمد الإجراءات المتاحة على حالة الحملة وصلاحياتك. تحقق من المعلومات قبل إغلاق الحملة أو حذفها."
    }
  },
  events: {
    fr: {
      introduction: "Les événements sont rattachés aux campagnes et servent à organiser les activités de collecte.",
      stepsTitle: "Gérer un événement",
      steps: [
        "Consultez les événements et vérifiez la campagne à laquelle chacun est rattaché.",
        "Créez un événement en sélectionnant une campagne, puis renseignez le titre, la description, la date et le lieu.",
        "Précisez les types de dons attendus et, si nécessaire, l'objectif financier.",
        "Modifiez les informations d'un événement ou supprimez-le à l'aide des actions proposées."
      ],
      noteTitle: "À retenir",
      note: "Un événement est associé à une campagne. Vérifiez cette association ainsi que la date et le lieu avant l'enregistrement."
    },
    en: {
      introduction: "Events are linked to campaigns and are used to organize collection activities.",
      stepsTitle: "Managing an event",
      steps: [
        "Review the events and check the campaign associated with each one.",
        "Create an event by selecting a campaign, then enter its title, description, date and location.",
        "Specify the expected donation types and, when relevant, the financial goal.",
        "Edit an event's information or delete it using the available actions."
      ],
      noteTitle: "Remember",
      note: "An event is associated with a campaign. Check this association, as well as the date and location, before saving."
    },
    ar: {
      introduction: "ترتبط الفعاليات بالحملات وتُستخدم لتنظيم أنشطة جمع التبرعات.",
      stepsTitle: "إدارة فعالية",
      steps: [
        "راجع الفعاليات وتحقق من الحملة المرتبطة بكل فعالية.",
        "أنشئ فعالية باختيار حملة، ثم أدخل العنوان والوصف والتاريخ والمكان.",
        "حدد أنواع التبرعات المتوقعة، والهدف المالي عند الحاجة.",
        "عدّل معلومات الفعالية أو احذفها باستخدام الإجراءات المتاحة."
      ],
      noteTitle: "تذكير",
      note: "ترتبط الفعالية بحملة. تحقق من هذا الارتباط ومن التاريخ والمكان قبل الحفظ."
    }
  },
  "financial-donations": {
    fr: {
      introduction: "Ce module sert à consulter les dons financiers et leur statut de paiement. La création et le paiement des dons s'effectuent depuis le site public.",
      stepsTitle: "Consulter les dons financiers",
      steps: [
        "Filtrez la liste par statut, campagne ou période pour retrouver les dons recherchés.",
        "Consultez la référence, le montant, la campagne, la date, le statut et l'identification du donateur.",
        "Ouvrez le détail pour afficher les informations du don et les références de paiement disponibles.",
        "Affichez le reçu PDF lorsqu'il est disponible après validation du paiement."
      ],
      noteTitle: "Important",
      note: "Le back-office ne crée pas et ne déclenche pas le paiement d'un don financier. Ces opérations sont réalisées sur le site public."
    },
    en: {
      introduction: "This module is used to view financial donations and their payment status. Donations are created and paid for on the public website.",
      stepsTitle: "Reviewing financial donations",
      steps: [
        "Filter the list by status, campaign or date range to find the donations you need.",
        "Review the reference, amount, campaign, date, status and donor identification.",
        "Open the details to view donation information and available payment references.",
        "Open the PDF receipt when it becomes available after payment validation."
      ],
      noteTitle: "Important",
      note: "The back office does not create or initiate payments for financial donations. These operations take place on the public website."
    },
    ar: {
      introduction: "تُستخدم هذه الوحدة لعرض التبرعات المالية وحالة الدفع الخاصة بها. ويتم إنشاء التبرعات ودفعها عبر الموقع العام.",
      stepsTitle: "مراجعة التبرعات المالية",
      steps: [
        "صفِّ القائمة حسب الحالة أو الحملة أو الفترة الزمنية للعثور على التبرعات المطلوبة.",
        "راجع المرجع والمبلغ والحملة والتاريخ والحالة وبيانات تعريف المتبرع.",
        "افتح التفاصيل لعرض معلومات التبرع ومراجع الدفع المتاحة.",
        "اعرض إيصال PDF عندما يصبح متاحًا بعد تأكيد الدفع."
      ],
      noteTitle: "مهم",
      note: "لا ينشئ نظام الإدارة تبرعًا ماليًا ولا يبدأ عملية الدفع. تتم هذه العمليات عبر الموقع العام."
    }
  },
  "natural-donations": {
    fr: {
      introduction: "Le module Dons en nature centralise les déclarations, leur validation, la réception des articles et leur éventuelle entrée en stock.",
      stepsTitle: "Traiter un don en nature",
      steps: [
        "Ouvrez une déclaration pour consulter les articles, les quantités déclarées, le mode de réception et l'adresse associée.",
        "Selon la situation, planifiez une collecte, validez la déclaration ou refusez-la en indiquant le motif demandé.",
        "Lors de la réception, renseignez les quantités reçues et l'état de chaque article, puis indiquez s'il est conforme.",
        "Après réception, utilisez l'action d'entrée en stock pour ajouter les articles conformes au stock."
      ],
      noteTitle: "Attention",
      note: "Vérifiez les quantités et l'état réel des articles. Seuls les articles conformes doivent être ajoutés au stock."
    },
    en: {
      introduction: "The In-kind Donations module centralizes declarations, validation, item reception and possible stock intake.",
      stepsTitle: "Processing an in-kind donation",
      steps: [
        "Open a declaration to review its items, declared quantities, reception method and associated address.",
        "Depending on the situation, schedule a collection, validate the declaration or reject it with the required reason.",
        "When receiving items, enter the quantities received and the condition of each item, then indicate whether it is compliant.",
        "After reception, use the stock-in action to add compliant items to inventory."
      ],
      noteTitle: "Important",
      note: "Check the actual quantities and condition of the items. Only compliant items should be added to stock."
    },
    ar: {
      introduction: "تجمع وحدة التبرعات العينية التصريحات والتحقق منها واستلام العناصر وإمكانية إدخالها إلى المخزون.",
      stepsTitle: "معالجة تبرع عيني",
      steps: [
        "افتح التصريح لمراجعة العناصر والكميات المصرح بها وطريقة الاستلام والعنوان المرتبط.",
        "حسب الحالة، قم بجدولة عملية جمع أو اعتماد التصريح أو رفضه مع إدخال السبب المطلوب.",
        "عند الاستلام، أدخل الكميات المستلمة وحالة كل عنصر، ثم حدد ما إذا كان مطابقًا.",
        "بعد الاستلام، استخدم إجراء الإدخال إلى المخزون لإضافة العناصر المطابقة."
      ],
      noteTitle: "تنبيه",
      note: "تحقق من الكميات والحالة الفعلية للعناصر. يجب إضافة العناصر المطابقة فقط إلى المخزون."
    }
  },
  collects: {
    fr: {
      introduction: "Le module Collectes permet de suivre les collectes planifiées et de confirmer leur réception.",
      stepsTitle: "Suivre une collecte",
      steps: [
        "Consultez le lieu, la date prévue et le statut de chaque collecte.",
        "Modifiez le lieu ou la date prévue si l'organisation de la collecte change.",
        "Après réalisation et réception, utilisez l'action de confirmation pour marquer la collecte comme terminée."
      ],
      noteTitle: "À retenir",
      note: "Confirmez uniquement une collecte effectivement réalisée. La confirmation fait évoluer son statut."
    },
    en: {
      introduction: "The Collections module lets you track scheduled collections and confirm their reception.",
      stepsTitle: "Tracking a collection",
      steps: [
        "Review the location, planned date and status of each collection.",
        "Update the location or planned date if the collection arrangements change.",
        "After the collection has taken place and items have been received, use the confirmation action to mark it as completed."
      ],
      noteTitle: "Remember",
      note: "Only confirm a collection that has actually taken place. Confirmation changes its status."
    },
    ar: {
      introduction: "تتيح وحدة عمليات الجمع متابعة عمليات الجمع المجدولة وتأكيد استلامها.",
      stepsTitle: "متابعة عملية جمع",
      steps: [
        "راجع مكان وتاريخ وحالة كل عملية جمع.",
        "عدّل المكان أو التاريخ المخطط إذا تغيرت ترتيبات عملية الجمع.",
        "بعد تنفيذ عملية الجمع واستلام العناصر، استخدم إجراء التأكيد لتحديدها كمكتملة."
      ],
      noteTitle: "تذكير",
      note: "لا تؤكد إلا عملية جمع نُفذت بالفعل. يؤدي التأكيد إلى تغيير حالتها."
    }
  },
  missions: {
    fr: {
      introduction: "Le module Missions sert à organiser les missions et à suivre les inscriptions des bénévoles.",
      stepsTitle: "Gérer les missions et les inscriptions",
      steps: [
        "Créez une mission en renseignant son titre, ses dates, le nombre de places et les compétences requises.",
        "Une nouvelle mission est créée en brouillon. Consultez-la puis publiez-la lorsqu'elle est prête.",
        "Ouvrez le détail pour consulter les inscriptions et valider ou retirer la validation d'un bénévole.",
        "Selon son état, une mission peut être modifiée, terminée, annulée ou supprimée lorsqu'elle est encore en brouillon."
      ],
      noteTitle: "Attention",
      note: "Vérifiez la période et le nombre de places avant publication. Les actions disponibles dépendent du statut de la mission."
    },
    en: {
      introduction: "The Missions module is used to organize missions and track volunteer sign-ups.",
      stepsTitle: "Managing missions and sign-ups",
      steps: [
        "Create a mission by entering its title, dates, number of places and required skills.",
        "A new mission is created as a draft. Review it and publish it when it is ready.",
        "Open the details to review sign-ups and validate or remove a volunteer's validation.",
        "Depending on its status, a mission can be edited, completed, canceled or deleted while it is still a draft."
      ],
      noteTitle: "Important",
      note: "Check the dates and number of places before publishing. Available actions depend on the mission status."
    },
    ar: {
      introduction: "تُستخدم وحدة المهام لتنظيم المهام ومتابعة تسجيلات المتطوعين.",
      stepsTitle: "إدارة المهام والتسجيلات",
      steps: [
        "أنشئ مهمة بإدخال عنوانها وتواريخها وعدد الأماكن والمهارات المطلوبة.",
        "تُنشأ المهمة الجديدة كمسودة. راجعها ثم انشرها عندما تصبح جاهزة.",
        "افتح التفاصيل لمراجعة التسجيلات واعتماد تسجيل متطوع أو إزالة الاعتماد.",
        "حسب حالتها، يمكن تعديل المهمة أو إنهاؤها أو إلغاؤها أو حذفها ما دامت مسودة."
      ],
      noteTitle: "تنبيه",
      note: "تحقق من التواريخ وعدد الأماكن قبل النشر. تعتمد الإجراءات المتاحة على حالة المهمة."
    }
  },
  requests: {
    fr: {
      introduction: "Le module Demandes à traiter regroupe les demandes d'aide et de bénévolat accessibles à l'équipe de collecte.",
      stepsTitle: "Examiner une demande",
      steps: [
        "Filtrez les demandes par type, statut ou période.",
        "Ouvrez le détail pour consulter les informations fournies et les justificatifs associés.",
        "Prenez en charge la demande, puis choisissez l'action adaptée : approuver, refuser ou demander un complément.",
        "Lors d'un refus ou d'une demande de complément, renseignez le motif qui sera communiqué au demandeur."
      ],
      noteTitle: "Important",
      note: "Lisez les informations et justificatifs avant de prendre une décision. Le motif est obligatoire pour un refus ou une demande de complément."
    },
    en: {
      introduction: "The Requests module groups assistance and volunteer applications available to the collection team.",
      stepsTitle: "Reviewing a request",
      steps: [
        "Filter requests by type, status or date range.",
        "Open the details to review the submitted information and supporting documents.",
        "Take ownership of the request, then choose the appropriate action: approve, reject or request additional information.",
        "When rejecting or requesting additional information, enter the reason that will be communicated to the requester."
      ],
      noteTitle: "Important",
      note: "Review the information and supporting documents before making a decision. A reason is required when rejecting or requesting additional information."
    },
    ar: {
      introduction: "تجمع وحدة الطلبات قيد المعالجة طلبات المساعدة والتطوع المتاحة لفريق الجمع.",
      stepsTitle: "مراجعة طلب",
      steps: [
        "صفِّ الطلبات حسب النوع أو الحالة أو الفترة الزمنية.",
        "افتح التفاصيل لمراجعة المعلومات المقدمة والمستندات الداعمة.",
        "تولَّ معالجة الطلب، ثم اختر الإجراء المناسب: الموافقة أو الرفض أو طلب معلومات إضافية.",
        "عند الرفض أو طلب معلومات إضافية، أدخل السبب الذي سيتم إبلاغ مقدم الطلب به."
      ],
      noteTitle: "مهم",
      note: "راجع المعلومات والمستندات الداعمة قبل اتخاذ القرار. السبب إلزامي عند الرفض أو طلب معلومات إضافية."
    }
  },
  stock: {
    fr: {
      introduction: "Le module Stock permet de consulter les quantités disponibles, les catégories et les seuils d'alerte.",
      stepsTitle: "Gérer le stock",
      steps: [
        "Recherchez un article ou filtrez la liste par catégorie et par état.",
        "Créez un stock en sélectionnant le type d'objet, son intitulé et son seuil d'alerte.",
        "Ouvrez le détail pour consulter les articles rangés et les quantités reçues.",
        "Utilisez l'ajustement pour remplacer la quantité disponible et indiquez systématiquement le motif de l'opération."
      ],
      noteTitle: "Attention",
      note: "Un ajustement remplace la quantité disponible ; ce n'est pas une simple addition. Vérifiez la valeur et renseignez un motif explicite."
    },
    en: {
      introduction: "The Stock module lets you review available quantities, categories and alert thresholds.",
      stepsTitle: "Managing stock",
      steps: [
        "Search for an item or filter the list by category and status.",
        "Create a stock entry by selecting the object type, its title and its alert threshold.",
        "Open the details to review stored items and received quantities.",
        "Use the adjustment action to replace the available quantity and always provide a reason for the operation."
      ],
      noteTitle: "Important",
      note: "An adjustment replaces the available quantity; it does not simply add to it. Check the value and provide a clear reason."
    },
    ar: {
      introduction: "تتيح وحدة المخزون مراجعة الكميات المتاحة والفئات وحدود التنبيه.",
      stepsTitle: "إدارة المخزون",
      steps: [
        "ابحث عن عنصر أو صفِّ القائمة حسب الفئة والحالة.",
        "أنشئ عنصر مخزون باختيار نوع العنصر وعنوانه وحد التنبيه.",
        "افتح التفاصيل لمراجعة العناصر المخزنة والكميات المستلمة.",
        "استخدم إجراء التعديل لاستبدال الكمية المتاحة، وأدخل سبب العملية دائمًا."
      ],
      noteTitle: "تنبيه",
      note: "يستبدل تعديل المخزون الكمية المتاحة ولا يضيف إليها فقط. تحقق من القيمة وأدخل سببًا واضحًا."
    }
  },
  beneficiaries: {
    fr: {
      introduction: "Le module Bénéficiaires permet de suivre les dossiers des personnes ou structures accompagnées par l'association.",
      stepsTitle: "Consulter et gérer un dossier",
      steps: [
        "Recherchez un dossier ou filtrez les bénéficiaires selon leur statut.",
        "Ouvrez le détail pour consulter les informations du bénéficiaire, l'origine de la demande et les distributions reçues.",
        "Selon la situation, suspendez un dossier, réactivez-le ou clôturez-le.",
        "Confirmez le dossier concerné avant toute modification de statut."
      ],
      noteTitle: "Attention",
      note: "La clôture est une action définitive selon le libellé de confirmation affiché. Vérifiez le dossier avant de la déclencher."
    },
    en: {
      introduction: "The Beneficiaries module tracks the records of people or organizations supported by the association.",
      stepsTitle: "Reviewing and managing a record",
      steps: [
        "Search for a record or filter beneficiaries by status.",
        "Open the details to review beneficiary information, the request origin and distributions received.",
        "Depending on the situation, suspend a record, reactivate it or close it.",
        "Make sure you selected the correct record before changing its status."
      ],
      noteTitle: "Important",
      note: "Closing a record is presented as a permanent action in the confirmation prompt. Check the record before proceeding."
    },
    ar: {
      introduction: "تتيح وحدة المستفيدين متابعة ملفات الأشخاص أو الجهات التي تدعمها الجمعية.",
      stepsTitle: "مراجعة ملف وإدارته",
      steps: [
        "ابحث عن ملف أو صفِّ المستفيدين حسب الحالة.",
        "افتح التفاصيل لمراجعة معلومات المستفيد ومصدر الطلب والتوزيعات المستلمة.",
        "حسب الحالة، يمكنك تعليق الملف أو إعادة تفعيله أو إغلاقه.",
        "تأكد من اختيار الملف الصحيح قبل تغيير حالته."
      ],
      noteTitle: "تنبيه",
      note: "يُعرض إغلاق الملف كإجراء نهائي في رسالة التأكيد. تحقق من الملف قبل المتابعة."
    }
  },
  distributions: {
    fr: {
      introduction: "Le module Distributions suit la préparation des aides, la sortie des articles du stock et leur remise au bénéficiaire.",
      stepsTitle: "Préparer une distribution",
      steps: [
        "Créez une distribution en sélectionnant un dossier bénéficiaire actif, une date prévue, un stock et une quantité.",
        "Ouvrez le détail pour vérifier le bénéficiaire, la date, le statut et les lignes d'articles.",
        "Lorsque la préparation est prête, confirmez la sortie du stock.",
        "Après la remise effective de l'aide, confirmez la distribution. Si elle ne doit plus avoir lieu, utilisez l'annulation."
      ],
      noteTitle: "Attention",
      note: "Respectez l'ordre des opérations : préparation, sortie du stock, puis confirmation de la remise. Vérifiez les quantités avant la sortie."
    },
    en: {
      introduction: "The Distributions module tracks aid preparation, stock removal and delivery to the beneficiary.",
      stepsTitle: "Preparing a distribution",
      steps: [
        "Create a distribution by selecting an active beneficiary record, a planned date, a stock item and a quantity.",
        "Open the details to check the beneficiary, date, status and item lines.",
        "When preparation is complete, confirm the stock removal.",
        "After the aid has actually been handed over, confirm the distribution. If it should no longer take place, cancel it."
      ],
      noteTitle: "Important",
      note: "Follow the operation sequence: preparation, stock removal, then delivery confirmation. Check quantities before removing stock."
    },
    ar: {
      introduction: "تتابع وحدة التوزيعات تحضير المساعدات وإخراج العناصر من المخزون وتسليمها إلى المستفيد.",
      stepsTitle: "تحضير توزيع",
      steps: [
        "أنشئ توزيعًا باختيار ملف مستفيد نشط وتاريخ مخطط وعنصر من المخزون وكمية.",
        "افتح التفاصيل للتحقق من المستفيد والتاريخ والحالة وبنود العناصر.",
        "عند اكتمال التحضير، أكد إخراج العناصر من المخزون.",
        "بعد تسليم المساعدة فعليًا، أكد التوزيع. وإذا لم يعد من المفترض تنفيذه، قم بإلغائه."
      ],
      noteTitle: "تنبيه",
      note: "اتبع تسلسل العمليات: التحضير، ثم إخراج المخزون، ثم تأكيد التسليم. تحقق من الكميات قبل إخراجها."
    }
  },
  treasury: {
    fr: {
      introduction: "La Trésorerie présente les opérations financières, les recettes, les dépenses et le solde, avec un suivi des dépenses liées aux événements.",
      stepsTitle: "Consulter et enregistrer les opérations",
      steps: [
        "Consultez les indicateurs de dons reçus, autres recettes, dépenses et solde.",
        "Filtrez les opérations par événement, catégorie ou période.",
        "Pour enregistrer une dépense, sélectionnez un événement, renseignez le montant, la catégorie et la date, puis ajoutez un justificatif textuel ou une image.",
        "Ouvrez le détail pour consulter les informations et le justificatif. Utilisez les exports disponibles pour produire un rapport."
      ],
      noteTitle: "Important",
      note: "Une dépense doit être associée à un événement et comporter un justificatif textuel ou une image, mais pas les deux simultanément."
    },
    en: {
      introduction: "Treasury displays financial transactions, income, expenses and balance, including expenses associated with events.",
      stepsTitle: "Reviewing and recording transactions",
      steps: [
        "Review the indicators for received donations, other income, expenses and balance.",
        "Filter transactions by event, category or date range.",
        "To record an expense, select an event, enter the amount, category and date, then add either text proof or an image.",
        "Open the details to review the information and proof. Use the available export options to produce a report."
      ],
      noteTitle: "Important",
      note: "An expense must be associated with an event and include either text proof or an image, but not both at the same time."
    },
    ar: {
      introduction: "تعرض الخزينة العمليات المالية والإيرادات والنفقات والرصيد، مع متابعة النفقات المرتبطة بالفعاليات.",
      stepsTitle: "مراجعة العمليات وتسجيلها",
      steps: [
        "راجع مؤشرات التبرعات المستلمة والإيرادات الأخرى والنفقات والرصيد.",
        "صفِّ العمليات حسب الفعالية أو الفئة أو الفترة الزمنية.",
        "لتسجيل نفقة، اختر فعالية وأدخل المبلغ والفئة والتاريخ، ثم أرفق مستندًا نصيًا أو صورة.",
        "افتح التفاصيل لمراجعة المعلومات والمستند الداعم. استخدم خيارات التصدير المتاحة لإعداد تقرير."
      ],
      noteTitle: "مهم",
      note: "يجب ربط النفقة بفعالية وإرفاق مستند نصي أو صورة، وليس كليهما في الوقت نفسه."
    }
  },
  receipts: {
    fr: {
      introduction: "Le module Reçus permet d'ouvrir les reçus PDF des dons financiers dont le paiement a réussi.",
      stepsTitle: "Afficher un reçu",
      steps: [
        "Consultez la référence du don, le donateur, le montant, la date de paiement et le statut.",
        "Repérez les dons dont le statut est « Réussi ».",
        "Utilisez l'action d'affichage pour ouvrir le reçu PDF dans un nouvel onglet."
      ],
      noteTitle: "À retenir",
      note: "Les reçus concernent les dons financiers réussis. Le document PDF est généré par le backend au moment de son ouverture."
    },
    en: {
      introduction: "The Receipts module lets you open PDF receipts for financial donations whose payment succeeded.",
      stepsTitle: "Opening a receipt",
      steps: [
        "Review the donation reference, donor, amount, payment date and status.",
        "Identify donations with the “Successful” status.",
        "Use the view action to open the PDF receipt in a new tab."
      ],
      noteTitle: "Remember",
      note: "Receipts are available for successful financial donations. The PDF is generated by the backend when it is opened."
    },
    ar: {
      introduction: "تتيح وحدة الإيصالات فتح إيصالات PDF للتبرعات المالية التي نجحت عملية دفعها.",
      stepsTitle: "عرض إيصال",
      steps: [
        "راجع مرجع التبرع والمتبرع والمبلغ وتاريخ الدفع والحالة.",
        "حدد التبرعات التي تحمل حالة «ناجح».",
        "استخدم إجراء العرض لفتح إيصال PDF في علامة تبويب جديدة."
      ],
      noteTitle: "تذكير",
      note: "تتوفر الإيصالات للتبرعات المالية الناجحة. ينشئ الخادم ملف PDF عند فتحه."
    }
  },
  users: {
    fr: {
      introduction: "Le module Utilisateurs est réservé à l'administration. Il permet de consulter les comptes, leur état et les rôles qui leur sont attribués.",
      stepsTitle: "Gérer les comptes et les rôles",
      steps: [
        "Recherchez un compte par nom ou adresse e-mail et filtrez les comptes actifs ou inactifs.",
        "Ouvrez le détail pour consulter les coordonnées, le statut, les rôles et l'activité associée.",
        "Activez ou désactivez un compte selon les besoins. La désactivation invalide les sessions actives.",
        "Attribuez ou révoquez les rôles depuis la gestion des rôles du compte."
      ],
      noteTitle: "Attention",
      note: "L'attribution d'un rôle modifie les accès disponibles dans le back-office. Vérifiez le rôle choisi avant de confirmer."
    },
    en: {
      introduction: "The Users module is restricted to administrators. It lets them review accounts, their status and assigned roles.",
      stepsTitle: "Managing accounts and roles",
      steps: [
        "Search for an account by name or email address and filter active or inactive accounts.",
        "Open the details to review contact information, status, roles and related activity.",
        "Activate or deactivate an account as needed. Deactivation invalidates active sessions.",
        "Assign or revoke roles from the account's role management area."
      ],
      noteTitle: "Important",
      note: "Assigning a role changes the access available in the back office. Check the selected role before confirming."
    },
    ar: {
      introduction: "وحدة المستخدمين مخصصة للمسؤولين. تتيح مراجعة الحسابات وحالتها والأدوار المسندة إليها.",
      stepsTitle: "إدارة الحسابات والأدوار",
      steps: [
        "ابحث عن حساب بالاسم أو البريد الإلكتروني وصفِّ الحسابات النشطة أو غير النشطة.",
        "افتح التفاصيل لمراجعة معلومات الاتصال والحالة والأدوار والنشاط المرتبط.",
        "فعّل الحساب أو أوقفه حسب الحاجة. يؤدي إيقاف الحساب إلى إبطال الجلسات النشطة.",
        "أسند الأدوار أو ألغِ إسنادها من قسم إدارة أدوار الحساب."
      ],
      noteTitle: "تنبيه",
      note: "يؤدي إسناد دور إلى تغيير صلاحيات الوصول المتاحة في نظام الإدارة. تحقق من الدور المحدد قبل التأكيد."
    }
  },
  notifications: {
    fr: {
      introduction: "La page Notifications regroupe les notifications associées à votre compte.",
      stepsTitle: "Consulter les notifications",
      steps: [
        "Choisissez d'afficher toutes les notifications, uniquement les non lues ou uniquement les lues.",
        "Marquez une notification comme lue ou utilisez l'action globale pour tout marquer comme lu.",
        "Supprimez une notification si l'action est disponible.",
        "Utilisez la pagination pour parcourir les résultats lorsque plusieurs pages sont présentes."
      ],
      noteTitle: "À retenir",
      note: "La lecture ou la suppression d'une notification met à jour les données du compte. Vérifiez le message avant de le supprimer."
    },
    en: {
      introduction: "The Notifications page gathers notifications associated with your account.",
      stepsTitle: "Reviewing notifications",
      steps: [
        "Choose to display all notifications, unread notifications only or read notifications only.",
        "Mark an individual notification as read or use the global action to mark all as read.",
        "Delete a notification when the action is available.",
        "Use pagination to browse results when multiple pages are available."
      ],
      noteTitle: "Remember",
      note: "Reading or deleting a notification updates the account data. Review the message before deleting it."
    },
    ar: {
      introduction: "تجمع صفحة الإشعارات الإشعارات المرتبطة بحسابك.",
      stepsTitle: "مراجعة الإشعارات",
      steps: [
        "اختر عرض جميع الإشعارات أو غير المقروءة فقط أو المقروءة فقط.",
        "حدد إشعارًا كمقروء أو استخدم الإجراء العام لتحديد الكل كمقروء.",
        "احذف إشعارًا عندما يكون الإجراء متاحًا.",
        "استخدم ترقيم الصفحات لتصفح النتائج عند توفر عدة صفحات."
      ],
      noteTitle: "تذكير",
      note: "يؤدي فتح الإشعار كمقروء أو حذفه إلى تحديث بيانات الحساب. راجع الرسالة قبل حذفها."
    }
  },
  profile: {
    fr: {
      introduction: "Le profil regroupe les informations personnelles, l'adresse et les paramètres de sécurité de votre compte.",
      stepsTitle: "Mettre à jour votre profil",
      steps: [
        "Dans les informations personnelles, modifiez les champs nécessaires puis enregistrez.",
        "Mettez à jour les informations d'adresse dans la section correspondante.",
        "Pour changer votre mot de passe, renseignez le mot de passe actuel, le nouveau mot de passe et sa confirmation.",
        "Consultez la section Sécurité pour connaître les options disponibles. Certaines fonctions peuvent ne pas être activées par le serveur."
      ],
      noteTitle: "Sécurité",
      note: "Choisissez un mot de passe robuste et ne le partagez jamais. Les options indisponibles côté serveur ne peuvent pas être activées depuis l'interface."
    },
    en: {
      introduction: "Your profile contains your personal information, address and account security settings.",
      stepsTitle: "Updating your profile",
      steps: [
        "In Personal information, edit the required fields and save your changes.",
        "Update your address information in the corresponding section.",
        "To change your password, enter your current password, the new password and its confirmation.",
        "Review the Security section to see the available options. Some features may not be enabled by the server."
      ],
      noteTitle: "Security",
      note: "Choose a strong password and never share it. Options unavailable on the server cannot be enabled from the interface."
    },
    ar: {
      introduction: "يحتوي ملفك الشخصي على معلوماتك الشخصية وعنوانك وإعدادات أمان الحساب.",
      stepsTitle: "تحديث ملفك الشخصي",
      steps: [
        "في قسم المعلومات الشخصية، عدّل الحقول المطلوبة ثم احفظ التغييرات.",
        "حدّث معلومات العنوان في القسم المخصص لها.",
        "لتغيير كلمة المرور، أدخل كلمة المرور الحالية والجديدة ثم أكدها.",
        "راجع قسم الأمان لمعرفة الخيارات المتاحة. قد لا تكون بعض الميزات مفعلة من الخادم."
      ],
      noteTitle: "الأمان",
      note: "اختر كلمة مرور قوية ولا تشاركها أبدًا. لا يمكن تفعيل الخيارات غير المتاحة على الخادم من الواجهة."
    }
  }
};
