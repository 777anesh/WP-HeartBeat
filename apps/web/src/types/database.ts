export type UserRole = "admin" | "member";
export type SiteStatus = "active" | "paused" | "pending";
export type NotificationChannel = "in_app" | "email";

export type Organization = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
};

export type Profile = {
  id: string;
  organization_id: string | null;
  role: UserRole;
  full_name: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
};

export type Site = {
  id: string;
  organization_id: string;
  name: string;
  url: string;
  status: SiteStatus;
  plugin_secret: string | null;
  last_check_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Notification = {
  id: string;
  profile_id: string;
  site_id: string | null;
  channel: NotificationChannel;
  type: string;
  title: string;
  body: string | null;
  read_at: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: Organization;
        Insert: Omit<Organization, "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Organization>;
      };
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at" | "updated_at"> & {
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Profile>;
      };
      sites: {
        Row: Site;
        Insert: Omit<Site, "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Site>;
      };
      notifications: {
        Row: Notification;
        Insert: Omit<Notification, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Notification>;
      };
    };
    Enums: {
      user_role: UserRole;
      site_status: SiteStatus;
    };
  };
};
