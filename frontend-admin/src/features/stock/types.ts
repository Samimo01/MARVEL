export type StockItem = {
  id_stock: string;
  id_object: string | null;
  title: string;
  object_type: string | null;
  category: string | null;
  available_quantity: string;
  limit_alert: string | null;
};

export type StockCreatePayload = {
  id_object: string;
  title: string;
  limit_alert: string | null;
};

export type StockUpdatePayload = {
  id_object?: string | null;
  title?: string;
  limit_alert?: string | null;
};

export type StockQuantityPayload = {
  quantity: string;
  reason: string;
};

export type StockNaturalItem = {
  id_don_n: string;
  id_nat: string;
  description: string | null;
  declared_quantity: string | null;
  received_quantity: string | null;
  id_object: string | null;
  id_stock: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type ObjectType = {
  id_object: string;
  name: string;
  description: string | null;
  is_active: boolean;
};
