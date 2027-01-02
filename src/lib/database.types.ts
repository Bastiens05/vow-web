export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type AppRole = "vendor" | "couple";

export type VendorCategory =
  | "photographer"
  | "videographer"
  | "dj"
  | "florist"
  | "caterer"
  | "venue"
  | "planner"
  | "beauty"
  | "officiant"
  | "other";

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        {
          id: string;
          role: AppRole;
          full_name: string;
          email: string;
          notify_in_app: boolean;
          notify_push: boolean;
          notify_email: boolean;
          notify_reminders: boolean;
          email_token: string;
          is_internal?: boolean;
          beta_tester?: boolean;
          created_at: string;
          updated_at: string;
        },
        {
          id: string;
          role: AppRole;
          full_name?: string;
          email?: string;
          notify_in_app?: boolean;
          notify_push?: boolean;
          notify_email?: boolean;
          notify_reminders?: boolean;
          email_token?: string;
          created_at?: string;
          updated_at?: string;
        },
        {
          full_name?: string;
          notify_in_app?: boolean;
          notify_push?: boolean;
          notify_email?: boolean;
          notify_reminders?: boolean;
          updated_at?: string;
        }
      >;
      vendor_profiles: Table<
        {
          id: string;
          user_id: string;
          business_name: string;
          slug: string;
          category: VendorCategory;
          city: string;
          zone: string;
          description: string;
          contact_email: string;
          contact_phone: string;
          website: string;
          instagram: string;
          weddings_per_year: string;
          starting_price_cents: number | null;
          currency: string;
          published: boolean;
          is_internal?: boolean;
          logo_path: string | null;
          share_phone: boolean;
          share_email: boolean;
          stripe_account_id: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          user_id: string;
          business_name: string;
          slug: string;
          category: VendorCategory;
          city?: string;
          zone?: string;
          description?: string;
          contact_email?: string;
          contact_phone?: string;
          website?: string;
          instagram?: string;
          weddings_per_year?: string;
          starting_price_cents?: number | null;
          currency?: string;
          published?: boolean;
        },
        {
          business_name?: string;
          slug?: string;
          category?: VendorCategory;
          logo_path?: string | null;
          share_phone?: boolean;
          share_email?: boolean;
          stripe_account_id?: string | null;
          city?: string;
          zone?: string;
          description?: string;
          contact_email?: string;
          contact_phone?: string;
          website?: string;
          instagram?: string;
          weddings_per_year?: string;
          starting_price_cents?: number | null;
          currency?: string;
          published?: boolean;
        }
      >;
      vendor_offers: Table<
        {
          id: string;
          vendor_id: string;
          title: string;
          description: string;
          price_cents: number | null;
          promo_kind: "percent" | "amount" | null;
          promo_value: number | null;
          promo_label: string;
          promo_starts_on: string | null;
          promo_ends_on: string | null;
          sort_order: number;
          created_at: string;
        },
        {
          id?: string;
          vendor_id: string;
          title: string;
          description?: string;
          price_cents?: number | null;
          promo_kind?: "percent" | "amount" | null;
          promo_value?: number | null;
          promo_label?: string;
          promo_starts_on?: string | null;
          promo_ends_on?: string | null;
          sort_order?: number;
        },
        {
          title?: string;
          description?: string;
          price_cents?: number | null;
          promo_kind?: "percent" | "amount" | null;
          promo_value?: number | null;
          promo_label?: string;
          promo_starts_on?: string | null;
          promo_ends_on?: string | null;
          sort_order?: number;
        }
      >;
      vendor_photos: Table<
        {
          id: string;
          vendor_id: string;
          storage_path: string;
          caption: string;
          sort_order: number;
          created_at: string;
        },
        {
          id?: string;
          vendor_id: string;
          storage_path: string;
          caption?: string;
          sort_order?: number;
        },
        { caption?: string; sort_order?: number }
      >;
      weddings: Table<
        {
          id: string;
          created_by: string;
          partner_one_name: string;
          partner_one_last_name: string | null;
          partner_two_name: string;
          partner_two_last_name: string | null;
          wedding_date: string | null;
          venue_name: string;
          venue_city: string;
          photo_publish_ok?: boolean;
          is_demo: boolean;
          couple_preview: boolean;
          reminders_enabled: boolean;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          created_by: string;
          partner_one_name: string;
          partner_one_last_name?: string | null;
          partner_two_name: string;
          partner_two_last_name?: string | null;
          wedding_date?: string | null;
          venue_name?: string;
          venue_city?: string;
          reminders_enabled?: boolean;
        },
        {
          partner_one_name?: string;
          partner_one_last_name?: string | null;
          partner_two_name?: string;
          partner_two_last_name?: string | null;
          wedding_date?: string;
          venue_name?: string;
          venue_city?: string;
          reminders_enabled?: boolean;
        }
      >;
      wedding_members: Table<
        {
          id: string;
          wedding_id: string;
          user_id: string;
          member_role: AppRole;
          created_at: string;
        },
        { id?: string; wedding_id: string; user_id: string; member_role: AppRole },
        { member_role?: AppRole }
      >;
      invitations: Table<
        {
          id: string;
          wedding_id: string;
          email: string;
          token: string;
          invited_role: AppRole;
          invited_by: string;
          expires_at: string;
          accepted_at: string | null;
          accepted_by: string | null;
          invitee_name: string;
          invitee_trade: string;
          created_at: string;
        },
        {
          id?: string;
          wedding_id: string;
          email: string;
          token: string;
          invited_role: AppRole;
          invited_by: string;
          expires_at: string;
          accepted_at?: string | null;
          accepted_by?: string | null;
          invitee_name?: string;
          invitee_trade?: string;
        },
        { accepted_at?: string | null; accepted_by?: string | null }
      >;
      messages: Table<
        { id: string; wedding_id: string; author_id: string; vendor_user_id: string | null; body: string; created_at: string },
        { id?: string; wedding_id: string; author_id: string; vendor_user_id?: string | null; body: string },
        { body?: string }
      >;
      documents: Table<
        {
          id: string;
          wedding_id: string;
          uploaded_by: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          size_bytes: number;
          created_at: string;
        },
        {
          id?: string;
          wedding_id: string;
          uploaded_by: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          size_bytes: number;
        },
        { file_name?: string }
      >;
      timeline_slots: Table<
        {
          id: string;
          wedding_id: string;
          title: string;
          starts_at: string;
          place: string;
          notes: string;
          sort_order: number;
          created_by: string;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          wedding_id: string;
          title: string;
          starts_at: string;
          place?: string;
          notes?: string;
          sort_order?: number;
          created_by: string;
        },
        { title?: string; starts_at?: string; place?: string; notes?: string; sort_order?: number }
      >;
      timeline_comments: Table<
        { id: string; slot_id: string; author_id: string; body: string; created_at: string },
        { id?: string; slot_id: string; author_id: string; body: string },
        { body?: string }
      >;
      wedding_music: Table<
        { wedding_id: string; notes: string },
        { wedding_id: string; notes?: string },
        { notes?: string }
      >;
      wedding_practical: Table<
        {
          wedding_id: string;
          partner_one_phone: string;
          partner_two_phone: string;
          postal_address: string;
          ceremony_address: string;
          reception_address: string;
          key_contacts: string;
          notes: string;
          updated_at: string;
        },
        {
          wedding_id: string;
          partner_one_phone?: string;
          partner_two_phone?: string;
          postal_address?: string;
          ceremony_address?: string;
          reception_address?: string;
          key_contacts?: string;
          notes?: string;
        },
        {
          partner_one_phone?: string;
          partner_two_phone?: string;
          postal_address?: string;
          ceremony_address?: string;
          reception_address?: string;
          key_contacts?: string;
          notes?: string;
        }
      >;
      photo_groups: Table<
        {
          id: string;
          wedding_id: string;
          title: string;
          people: string;
          notes: string;
          sort_order: number;
          created_at: string;
          called_at: string | null;
          place: string;
        },
        { id?: string; wedding_id: string; title: string; people?: string; notes?: string; sort_order?: number; called_at?: string | null; place?: string },
        { title?: string; people?: string; notes?: string; sort_order?: number; called_at?: string | null; place?: string }
      >;
      guests: Table<
        {
          id: string;
          wedding_id: string;
          full_name: string;
          table_label: string;
          dietary: string;
          notes: string;
          sort_order: number;
          created_at: string;
        },
        {
          id?: string;
          wedding_id: string;
          full_name: string;
          table_label?: string;
          dietary?: string;
          notes?: string;
          sort_order?: number;
        },
        { full_name?: string; table_label?: string; dietary?: string; notes?: string; sort_order?: number }
      >;
      wedding_notifications: Table<
        {
          id: string;
          wedding_id: string;
          author_id: string;
          kind: string;
          body: string;
          created_at: string;
          message_id: string | null;
          recipient_user_id: string | null;
        },
        {
          id?: string;
          wedding_id: string;
          author_id: string;
          kind: string;
          body: string;
          message_id?: string | null;
        },
        { body?: string; message_id?: string | null }
      >;
      message_reads: Table<
        { message_id: string; user_id: string; read_at: string },
        { message_id: string; user_id: string; read_at?: string },
        { read_at?: string }
      >;
      notification_reads: Table<
        { notification_id: string; user_id: string; read_at: string },
        { notification_id: string; user_id: string; read_at?: string },
        { read_at?: string }
      >;
      push_subscriptions: Table<
        { id: string; user_id: string; endpoint: string; p256dh: string; auth_secret: string; created_at: string },
        { id?: string; user_id: string; endpoint: string; p256dh: string; auth_secret: string },
        { endpoint?: string }
      >;
      timeline_suggestions: Table<
        {
          id: string;
          wedding_id: string;
          author_id: string;
          label: string;
          slots: Json;
          created_at: string;
        },
        { wedding_id: string; author_id: string; label: string; slots: Json },
        Record<string, never>
      >;
      timeline_templates: Table<
        { id: string; user_id: string; name: string; slots: Json; created_at: string },
        { id?: string; user_id: string; name: string; slots: Json },
        { name?: string; slots?: Json }
      >;
      leads: Table<
        {
          id: string;
          vendor_id: string;
          full_names: string;
          email: string;
          phone: string;
          wedding_date: string | null;
          place: string;
          guest_count: number | null;
          message: string;
          status: string;
          wedding_id: string | null;
          source_ip: string;
          recommendation_id: string | null;
          created_at: string;
        },
        {
          vendor_id: string;
          full_names: string;
          email: string;
          phone?: string;
          wedding_date?: string | null;
          place?: string;
          guest_count?: number | null;
          message?: string;
          status?: string;
          source_ip?: string;
        },
        { status?: string; wedding_id?: string | null; recommendation_id?: string | null }
      >;
      reminders: Table<
        { id: string; wedding_id: string; milestone: number; kind: string; created_at: string },
        { wedding_id: string; milestone: number; kind: string },
        Record<string, never>
      >;
      signature_requests: Table<
        {
          id: string;
          document_id: string;
          wedding_id: string;
          requested_by: string;
          status: string;
          signer_name: string;
          signature_path: string;
          consent_at: string | null;
          signed_at: string | null;
          signed_by: string | null;
          signer_ip: string;
          signer_user_agent: string;
          document_sha256: string;
          created_at: string;
        },
        {
          document_id: string;
          wedding_id: string;
          requested_by: string;
          document_sha256: string;
          status?: string;
        },
        Record<string, never>
      >;
      payment_installments: Table<
        { id: string; quote_id: string; due_on: string; amount_cents: number; collected_on: string | null; label: string; kind: string },
        { quote_id: string; due_on: string; amount_cents: number; collected_on?: string | null; label?: string; kind?: string },
        { due_on?: string; amount_cents?: number; collected_on?: string | null; label?: string; kind?: string }
      >;
      wedding_time_entries: Table<
        { id: string; wedding_id: string; vendor_id: string; kind: string; minutes: number; note: string },
        { wedding_id: string; vendor_id: string; kind: string; minutes?: number; note?: string },
        { kind?: string; minutes?: number; note?: string }
      >;
      cashflow_snapshots: Table<
        { vendor_id: string; month: string; collected_cents: number; scheduled_cents: number; unscheduled_cents: number },
        { vendor_id: string; month: string; collected_cents?: number; scheduled_cents?: number; unscheduled_cents?: number },
        { collected_cents?: number; scheduled_cents?: number; unscheduled_cents?: number }
      >;
      vendor_cash_settings: Table<
        { vendor_id: string; thin_cents: number; include_unsigned: boolean },
        { vendor_id: string; thin_cents?: number; include_unsigned?: boolean },
        { thin_cents?: number; include_unsigned?: boolean }
      >;
      wedding_briefings: Table<
        { wedding_id: string; pronunciation_note: string; key_people: string },
        { wedding_id: string; pronunciation_note?: string; key_people?: string },
        { pronunciation_note?: string; key_people?: string }
      >;
      vendor_brief_notes: Table<
        { wedding_id: string; vendor_id: string; note: string },
        { wedding_id: string; vendor_id: string; note?: string },
        { note?: string }
      >;
      briefing_listens: Table<
        { id: string; wedding_id: string; user_id: string; listened_at: string },
        { wedding_id: string; user_id: string },
        Record<string, never>
      >;
      anniversary_templates: Table<
        { id: string; vendor_id: string; title: string; body: string; months_after: number; enabled: boolean; require_review: boolean },
        { vendor_id: string; title: string; body: string; months_after?: number; enabled?: boolean; require_review?: boolean },
        { title?: string; body?: string; months_after?: number; enabled?: boolean; require_review?: boolean }
      >;
      anniversary_queue: Table<
        { id: string; template_id: string; wedding_id: string; send_on: string; status: string },
        { template_id: string; wedding_id: string; send_on: string; status?: string },
        { send_on?: string; status?: string }
      >;
      marketing_optouts: Table<
        { id: string; email: string; vendor_id: string | null; user_id: string | null; created_at: string },
        { email: string; vendor_id?: string | null; user_id?: string | null },
        { user_id?: string | null }
      >;
      proven_references: Table<
        { id: string; vendor_id: string; wedding_id: string | null; month: string; venue_name: string; town: string; review: string; couple_public_name: string | null; published: boolean; confirmed: boolean },
        { vendor_id: string; month: string; venue_name: string; town?: string; review?: string; couple_public_name?: string | null; published?: boolean; confirmed?: boolean; wedding_id?: string | null },
        { month?: string; venue_name?: string; town?: string; review?: string; couple_public_name?: string | null; published?: boolean; confirmed?: boolean }
      >;
      vendor_credentials: Table<
        { id: string; vendor_id: string; kind: string; storage_path: string; file_name: string; expires_on: string | null; share_globally: boolean },
        { vendor_id: string; kind: string; storage_path: string; file_name: string; expires_on?: string | null; share_globally?: boolean },
        { kind?: string; storage_path?: string; file_name?: string; expires_on?: string | null; share_globally?: boolean }
      >;
      credential_shares: Table<
        { credential_id: string; wedding_id: string },
        { credential_id: string; wedding_id: string },
        Record<string, never>
      >;
      credential_links: Table<
        { token: string; credential_id: string; expires_at: string },
        { token: string; credential_id: string; expires_at: string },
        { expires_at?: string }
      >;
      delivery_tracks: Table<
        { wedding_id: string; vendor_id: string; promised_on: string; step_index: number; note: string; file_url: string },
        { wedding_id: string; vendor_id: string; promised_on: string; step_index?: number; note?: string; file_url?: string },
        { promised_on?: string; step_index?: number; note?: string; file_url?: string }
      >;
      crew_members: Table<
        { id: string; vendor_id: string; name: string; role: string; phone: string; email: string; rate_cents: number; rate_kind: string; notes: string; active: boolean },
        { vendor_id: string; name: string; role?: string; phone?: string; email?: string; rate_cents?: number; rate_kind?: string; notes?: string; active?: boolean },
        { name?: string; role?: string; phone?: string; email?: string; rate_cents?: number; rate_kind?: string; notes?: string; active?: boolean }
      >;
      crew_assignments: Table<
        { id: string; wedding_id: string; member_id: string; role: string; status: string; planned_minutes: number; paid: boolean },
        { wedding_id: string; member_id: string; role?: string; status?: string; planned_minutes?: number; paid?: boolean },
        { role?: string; status?: string; planned_minutes?: number; paid?: boolean }
      >;
      tech_templates: Table<
        { vendor_id: string; fields: Json },
        { vendor_id: string; fields?: Json },
        { fields?: Json }
      >;
      wedding_tech: Table<
        { wedding_id: string; vendor_id: string; fields: Json },
        { wedding_id: string; vendor_id: string; fields?: Json },
        { fields?: Json }
      >;
      venue_capabilities: Table<
        { wedding_id: string; fields: Json; share_with_couple: boolean },
        { wedding_id: string; fields?: Json; share_with_couple?: boolean },
        { fields?: Json; share_with_couple?: boolean }
      >;
      tech_issues: Table<
        { id: string; wedding_id: string; code: string; message: string; vendor_ids: string[] },
        { wedding_id: string; code: string; message: string; vendor_ids?: string[] },
        { code?: string; message?: string; vendor_ids?: string[] }
      >;
      cash_notices: Table<
        { vendor_id: string; month: string },
        { vendor_id: string; month: string },
        Record<string, never>
      >;
      quotes: Table<
        {
          id: string;
          wedding_id: string;
          vendor_id: string;
          number: number;
          title: string;
          amount_cents: number;
          status: string;
          decline_reason: string;
          created_at: string;
          valid_until: string | null;
          notes: string;
          legal_mentions: string;
          deposit_kind: string;
          deposit_value: number;
          discount_kind: string;
          discount_value: number;
          vat_exempt: boolean;
          vat_rate: number;
          source_quote_id: string | null;
          template_id: string | null;
        },
        {
          id?: string;
          wedding_id: string;
          vendor_id: string;
          number: number;
          title: string;
          amount_cents: number;
          status?: string;
          decline_reason?: string;
          valid_until?: string | null;
          notes?: string;
          legal_mentions?: string;
          deposit_kind?: string;
          deposit_value?: number;
          discount_kind?: string;
          discount_value?: number;
          vat_exempt?: boolean;
          vat_rate?: number;
          source_quote_id?: string | null;
          template_id?: string | null;
        },
        {
          status?: string;
          amount_cents?: number;
          decline_reason?: string;
          valid_until?: string | null;
          notes?: string;
          legal_mentions?: string;
          deposit_kind?: string;
          deposit_value?: number;
          discount_kind?: string;
          discount_value?: number;
          vat_exempt?: boolean;
          vat_rate?: number;
          title?: string;
        }
      >;
      invoices: Table<
        {
          id: string;
          wedding_id: string;
          vendor_id: string;
          quote_id: string | null;
          number: number;
          title: string;
          amount_cents: number;
          status: string;
          due_on: string | null;
          created_at: string;
          seller_name: string;
          seller_siret: string;
          seller_address: string;
          client_name: string;
          vat_exempt: boolean;
          payment_terms: string;
        },
        {
          id?: string;
          wedding_id: string;
          vendor_id: string;
          quote_id?: string | null;
          number: number;
          title: string;
          amount_cents: number;
          status?: string;
          due_on?: string | null;
          seller_name?: string;
          seller_siret?: string;
          seller_address?: string;
          client_name?: string;
          vat_exempt?: boolean;
          payment_terms?: string;
        },
        { status?: string }
      >;
      vendor_billing_identity: Table<
        {
          vendor_id: string;
          siret: string;
          legal_address: string;
          vat_exempt: boolean;
          payment_terms: string;
          updated_at: string;
        },
        {
          vendor_id: string;
          siret?: string;
          legal_address?: string;
          vat_exempt?: boolean;
          payment_terms?: string;
        },
        {
          siret?: string;
          legal_address?: string;
          vat_exempt?: boolean;
          payment_terms?: string;
        }
      >;
      vendor_invoice_counters: Table<
        { vendor_id: string; last_number: number },
        { vendor_id: string; last_number?: number },
        { last_number?: number }
      >;
      invoice_payments: Table<
        {
          id: string;
          invoice_id: string;
          vendor_id: string;
          wedding_id: string;
          kind: string;
          method: string;
          amount_cents: number;
          paid_on: string;
          created_at: string;
        },
        {
          invoice_id: string;
          vendor_id: string;
          wedding_id: string;
          kind: string;
          method: string;
          amount_cents: number;
          paid_on: string;
        },
        Record<string, never>
      >;
      vendor_activity: Table<
        {
          vendor_id: string;
          legal_status: string;
          urssaf_nature: string;
          vat_franchise: boolean;
          has_accountant: boolean;
          updated_at: string;
        },
        {
          vendor_id: string;
          legal_status: string;
          urssaf_nature: string;
          vat_franchise: boolean;
          has_accountant: boolean;
          updated_at?: string;
        },
        {
          legal_status?: string;
          urssaf_nature?: string;
          vat_franchise?: boolean;
          has_accountant?: boolean;
          updated_at?: string;
        }
      >;
      deposits: Table<
        {
          id: string;
          wedding_id: string;
          vendor_id: string;
          invoice_id: string | null;
          amount_cents: number;
          due_on: string;
          status: string;
          stripe_session_id: string | null;
          created_at: string;
        },
        {
          id?: string;
          wedding_id: string;
          vendor_id: string;
          invoice_id?: string | null;
          amount_cents: number;
          due_on: string;
          status?: string;
          stripe_session_id?: string | null;
        },
        { status?: string; stripe_session_id?: string | null }
      >;
      reviews: Table<
        {
          id: string;
          wedding_id: string;
          vendor_id: string;
          author_id: string;
          rating: number;
          body: string;
          status: string;
          created_at: string;
          flag_reason: string | null;
          flag_comment: string | null;
          flagged_at: string | null;
          flagged_by: string | null;
          decided_at: string | null;
          decided_by: string | null;
          admin_note: string;
        },
        {
          id?: string;
          wedding_id: string;
          vendor_id: string;
          author_id: string;
          rating: number;
          body?: string;
          status?: string;
        },
        {
          status?: string;
          flag_reason?: string | null;
          flag_comment?: string | null;
          flagged_at?: string | null;
          flagged_by?: string | null;
          decided_at?: string | null;
          decided_by?: string | null;
          admin_note?: string;
        }
      >;
      questionnaires: Table<
        {
          id: string;
          wedding_id: string;
          vendor_id: string;
          title: string;
          status: string;
          created_at: string;
        },
        { id?: string; wedding_id: string; vendor_id: string; title: string; status?: string },
        { title?: string; status?: string }
      >;
      questionnaire_items: Table<
        {
          id: string;
          questionnaire_id: string;
          prompt: string;
          answer: string;
          sort_order: number;
        },
        { id?: string; questionnaire_id: string; prompt: string; answer?: string; sort_order?: number },
        { prompt?: string; answer?: string; sort_order?: number }
      >;
      wedding_stops: Table<
        {
          id: string;
          wedding_id: string;
          label: string;
          address: string;
          starts_at: string | null;
          sort_order: number;
          created_at: string;
        },
        {
          id?: string;
          wedding_id: string;
          label: string;
          address: string;
          starts_at?: string | null;
          sort_order?: number;
        },
        { label?: string; address?: string; starts_at?: string | null; sort_order?: number }
      >;
      deliveries: Table<
        {
          id: string;
          wedding_id: string;
          vendor_id: string;
          title: string;
          expires_at: string | null;
          created_at: string;
        },
        { id?: string; wedding_id: string; vendor_id: string; title: string; expires_at?: string | null },
        { title?: string; expires_at?: string | null }
      >;
      mail_outbox: Table<
        {
          id: string;
          kind: string;
          to_email: string;
          subject: string;
          heading: string;
          body: string;
          button_label: string;
          button_url: string;
          unsubscribe_token: string | null;
          created_at: string;
          sent_at: string | null;
        },
        {
          id?: string;
          kind: string;
          to_email: string;
          subject: string;
          heading: string;
          body: string;
          button_label: string;
          button_url: string;
          unsubscribe_token?: string | null;
          created_at?: string;
          sent_at?: string | null;
        },
        { sent_at?: string | null }
      >;
      delivery_files: Table<
        {
          id: string;
          delivery_id: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          size_bytes: number;
          created_at: string;
        },
        {
          id?: string;
          delivery_id: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          size_bytes: number;
        },
        { file_name?: string }
      >;
      vendor_members: Table<
        { vendor_id: string; user_id: string; team_role: string; created_at: string },
        { vendor_id: string; user_id: string; team_role?: string },
        { team_role?: string }
      >;
      vendor_team_invites: Table<
        { id: string; vendor_id: string; email: string; token: string; expires_at: string; accepted_at: string | null; created_at: string },
        { vendor_id: string; email: string; token: string },
        { accepted_at?: string | null }
      >;
      availability_rules: Table<
        { id: string; vendor_id: string; weekday: number; start_time: string; end_time: string },
        { vendor_id: string; weekday: number; start_time: string; end_time: string },
        { start_time?: string; end_time?: string }
      >;
      appointments: Table<
        { id: string; vendor_id: string; wedding_id: string | null; full_name: string; email: string; starts_at: string; note: string; status: string; ics_token: string; created_at: string },
        { vendor_id: string; wedding_id?: string | null; full_name: string; email: string; starts_at: string; note?: string },
        { status?: string }
      >;
      rsvp_pages: Table<
        { wedding_id: string; token: string; enabled: boolean },
        { wedding_id: string; token: string; enabled?: boolean },
        { enabled?: boolean; token?: string }
      >;
      rsvp_answers: Table<
        { id: string; wedding_id: string; full_name: string; attending: boolean; diet: string; created_at: string },
        { wedding_id: string; full_name: string; attending: boolean; diet?: string },
        { diet?: string }
      >;
      seating_tables: Table<
        { id: string; wedding_id: string; name: string; capacity: number; sort_order: number },
        { wedding_id: string; name: string; capacity?: number; sort_order?: number },
        { name?: string; capacity?: number }
      >;
      seating_assignments: Table<
        { guest_id: string; table_id: string },
        { guest_id: string; table_id: string },
        { table_id?: string }
      >;
      wedding_budgets: Table<
        { wedding_id: string; total_cents: number },
        { wedding_id: string; total_cents?: number },
        { total_cents?: number }
      >;
      budget_lines: Table<
        {
          id: string;
          wedding_id: string;
          label: string;
          amount_cents: number;
          sort_order: number;
          paid: boolean;
          vendor_user_id: string | null;
        },
        {
          wedding_id: string;
          label: string;
          amount_cents: number;
          sort_order?: number;
          paid?: boolean;
          vendor_user_id?: string | null;
        },
        { label?: string; amount_cents?: number; paid?: boolean; vendor_user_id?: string | null }
      >;
      wedding_sites: Table<
        { wedding_id: string; slug: string; published: boolean; place: string; programme: string; note: string },
        { wedding_id: string; slug: string; published?: boolean; place?: string; programme?: string; note?: string },
        { slug?: string; published?: boolean; place?: string; programme?: string; note?: string }
      >;
      calendar_feeds: Table<
        { user_id: string; token: string; revoked_at: string | null },
        { user_id: string; token: string },
        { token?: string; revoked_at?: string | null }
      >;
      timeline_assignees: Table<
        { slot_id: string; user_id: string },
        { slot_id: string; user_id: string },
        Record<string, never>
      >;
      timeline_ready: Table<
        { slot_id: string; wedding_id: string; user_id: string; ready_at: string },
        { slot_id: string; wedding_id: string; user_id: string },
        Record<string, never>
      >;
      rain_plans: Table<
        { wedding_id: string; active: boolean; note: string },
        { wedding_id: string; active?: boolean; note?: string },
        { active?: boolean; note?: string }
      >;
      rain_stops: Table<
        { id: string; wedding_id: string; label: string; address: string; sort_order: number },
        { wedding_id: string; label: string; address: string; sort_order?: number },
        { label?: string; address?: string }
      >;
      rain_slots: Table<
        { id: string; wedding_id: string; title: string; starts_at: string; place: string; sort_order: number },
        { wedding_id: string; title: string; starts_at: string; place?: string; sort_order?: number },
        { title?: string; starts_at?: string; place?: string }
      >;
      technical_needs: Table<
        {
          wedding_id: string;
          user_id: string;
          vehicle: string;
          access_start: string | null;
          access_end: string | null;
          parking: string;
          power_w: number;
          sockets: number;
          setup_minutes: number;
          space_note: string;
        },
        {
          wedding_id: string;
          user_id: string;
          vehicle?: string;
          access_start?: string | null;
          access_end?: string | null;
          parking?: string;
          power_w?: number;
          sockets?: number;
          setup_minutes?: number;
          space_note?: string;
        },
        {
          vehicle?: string;
          access_start?: string | null;
          access_end?: string | null;
          parking?: string;
          power_w?: number;
          sockets?: number;
          setup_minutes?: number;
          space_note?: string;
        }
      >;
      venue_limits: Table<
        { wedding_id: string; power_w: number | null; parking_note: string },
        { wedding_id: string; power_w?: number | null; parking_note?: string },
        { power_w?: number | null; parking_note?: string }
      >;
      weather_settings: Table<
        {
          wedding_id: string;
          enabled: boolean;
          rain_mm: number;
          rain_probability: number;
          wind_kmh: number;
          latitude: number | null;
          longitude: number | null;
        },
        {
          wedding_id: string;
          enabled?: boolean;
          rain_mm?: number;
          rain_probability?: number;
          wind_kmh?: number;
          latitude?: number | null;
          longitude?: number | null;
        },
        {
          enabled?: boolean;
          rain_mm?: number;
          rain_probability?: number;
          wind_kmh?: number;
          latitude?: number | null;
          longitude?: number | null;
        }
      >;
      weather_checks: Table<
        { wedding_id: string; checked_on: string },
        { wedding_id: string; checked_on: string },
        Record<string, never>
      >;
      recommendations: Table<
        { id: string; wedding_id: string; from_user_id: string; vendor_id: string; token: string; created_at: string },
        { wedding_id: string; from_user_id: string; vendor_id: string; token: string },
        Record<string, never>
      >;
      admins: Table<{ user_id: string; created_at: string }, { user_id: string; created_at?: string }, { user_id?: string }>;
      vendor_billing: Table<
        {
          vendor_id: string;
          status: "trialing" | "active" | "expired" | "tester";
          trial_ends_at: string;
          trial_started_at: string | null;
          tester_until: string | null;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          cancel_at: string | null;
          billing_interval: "month" | "year" | null;
          plan: "essentiel" | "pro" | "studio";
          comped: boolean;
          free_until: string | null;
          discount_percent: number | null;
          referral_credit_cents: number;
          intended_plan: "essentiel" | "pro" | "studio" | null;
          founder_forfeited: boolean;
          founder_unpaid_since: string | null;
          beta_tester: boolean;
          beta_tester_started_at?: string | null;
          switch_offer_until: string | null;
          updated_at: string;
        },
        {
          vendor_id: string;
          status?: "trialing" | "active" | "expired" | "tester";
          trial_ends_at: string;
          tester_until?: string | null;
          plan?: "essentiel" | "pro" | "studio";
          comped?: boolean;
          free_until?: string | null;
          discount_percent?: number | null;
          referral_credit_cents?: number;
          intended_plan?: "essentiel" | "pro" | "studio" | null;
          founder_forfeited?: boolean;
          founder_unpaid_since?: string | null;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          cancel_at?: string | null;
          billing_interval?: "month" | "year" | null;
        },
        {
          status?: "trialing" | "active" | "expired" | "tester";
          trial_ends_at?: string;
          tester_until?: string | null;
          plan?: "essentiel" | "pro" | "studio";
          comped?: boolean;
          free_until?: string | null;
          discount_percent?: number | null;
          referral_credit_cents?: number;
          intended_plan?: "essentiel" | "pro" | "studio" | null;
          founder_forfeited?: boolean;
          founder_unpaid_since?: string | null;
          beta_tester?: boolean;
          switch_offer_until?: string | null;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          cancel_at?: string | null;
          billing_interval?: "month" | "year" | null;
        }
      >;
      stripe_webhook_events: Table<
        { id: string; received_at: string },
        { id: string; received_at?: string },
        { id?: string; received_at?: string }
      >;
      switch_offers: Table<
        {
          id: string;
          vendor_id: string;
          siren: string;
          plan: "essentiel" | "pro" | "studio";
          proof_note: string;
          status: "pending" | "approved" | "rejected";
          decided_at: string | null;
          created_at: string;
        },
        {
          vendor_id: string;
          siren: string;
          plan: "essentiel" | "pro" | "studio";
          proof_note: string;
          status?: "pending" | "approved" | "rejected";
          decided_at?: string | null;
        },
        {
          status?: "pending" | "approved" | "rejected";
          decided_at?: string | null;
          proof_note?: string;
        }
      >;
      tester_grants: Table<
        {
          id: string;
          email: string;
          first_name: string;
          last_name: string;
          trade: string;
          plan: "essentiel" | "pro" | "studio";
          free_until: string | null;
          discount_percent: number | null;
          grant_type: "tester" | "lifetime";
          status: "invited" | "accepted" | "revoked";
          invited_by: string | null;
          token: string;
          vendor_id: string | null;
          created_at: string;
          accepted_at: string | null;
          revoked_at: string | null;
        },
        {
          email: string;
          first_name?: string;
          last_name?: string;
          trade?: string;
          plan?: "essentiel" | "pro" | "studio";
          free_until: string;
          discount_percent?: number;
          status?: "invited" | "accepted" | "revoked";
          invited_by?: string | null;
          token: string;
          vendor_id?: string | null;
        },
        {
          email?: string;
          first_name?: string;
          last_name?: string;
          trade?: string;
          plan?: "essentiel" | "pro" | "studio";
          free_until?: string;
          discount_percent?: number;
          status?: "invited" | "accepted" | "revoked";
          invited_by?: string | null;
          token?: string;
          vendor_id?: string | null;
          accepted_at?: string | null;
          revoked_at?: string | null;
          grant_type?: "tester" | "lifetime";
        }
      >;
      vendor_document_templates: Table<
        {
          id: string;
          vendor_id: string;
          title: string;
          note: string;
          required: boolean;
          offset_days: number | null;
          position: number;
          created_at: string;
        },
        {
          vendor_id: string;
          title: string;
          note?: string;
          required?: boolean;
          offset_days?: number | null;
          position?: number;
        },
        {
          title?: string;
          note?: string;
          required?: boolean;
          offset_days?: number | null;
          position?: number;
        }
      >;
      wedding_document_requests: Table<
        {
          id: string;
          wedding_id: string;
          vendor_id: string;
          template_id: string | null;
          title: string;
          note: string;
          required: boolean;
          due_on: string | null;
          position: number;
          status: "needed" | "sent" | "validated" | "correction";
          file_path: string | null;
          file_name: string | null;
          correction_note: string;
          submitted_at: string | null;
          reviewed_at: string | null;
          created_at: string;
        },
        {
          wedding_id: string;
          vendor_id: string;
          template_id?: string | null;
          title: string;
          note?: string;
          required?: boolean;
          due_on?: string | null;
          position?: number;
          status?: "needed" | "sent" | "validated" | "correction";
        },
        {
          status?: "needed" | "sent" | "validated" | "correction";
          file_path?: string | null;
          file_name?: string | null;
          correction_note?: string;
          submitted_at?: string | null;
          reviewed_at?: string | null;
        }
      >;
      vendor_vault_files: Table<
        {
          id: string;
          vendor_id: string;
          title: string;
          category: "rc_pro" | "kbis" | "tech" | "cgv" | "other";
          storage_path: string;
          file_name: string;
          mime_type: string;
          expires_on: string | null;
          alert_days: number;
          auto_share: boolean;
          created_at: string;
          updated_at: string;
        },
        {
          vendor_id: string;
          title: string;
          category?: "rc_pro" | "kbis" | "tech" | "cgv" | "other";
          storage_path: string;
          file_name: string;
          mime_type?: string;
          expires_on?: string | null;
          alert_days?: number;
          auto_share?: boolean;
        },
        {
          title?: string;
          category?: "rc_pro" | "kbis" | "tech" | "cgv" | "other";
          storage_path?: string;
          file_name?: string;
          mime_type?: string;
          expires_on?: string | null;
          alert_days?: number;
          auto_share?: boolean;
          updated_at?: string;
        }
      >;
      vendor_vault_versions: Table<
        { id: string; file_id: string; storage_path: string; file_name: string; created_at: string },
        { file_id: string; storage_path: string; file_name: string },
        Record<string, never>
      >;
      vendor_vault_shares: Table<
        { id: string; file_id: string; wedding_id: string; recipient_user_id: string | null; created_at: string },
        { file_id: string; wedding_id: string; recipient_user_id?: string | null },
        Record<string, never>
      >;
      grant_notices: Table<
        {
          id: string;
          user_id: string;
          grant_id: string;
          body: string;
          created_at: string;
          seen_at: string | null;
          activated_at: string | null;
        },
        {
          user_id: string;
          grant_id: string;
          body: string;
          seen_at?: string | null;
          activated_at?: string | null;
        },
        {
          seen_at?: string | null;
          activated_at?: string | null;
          body?: string;
        }
      >;
      admin_notices: Table<
        {
          id: string;
          profile_id: string;
          body: string;
          href: string;
          created_at: string;
        },
        { profile_id: string; body: string; href?: string },
        { body?: string }
      >;
      admin_notice_reads: Table<
        { notice_id: string; user_id: string; read_at: string },
        { notice_id: string; user_id: string; read_at?: string },
        { read_at?: string }
      >;
      recommendation_events: Table<
        { id: string; recommendation_id: string; kind: string; created_at: string },
        { recommendation_id: string; kind: string },
        Record<string, never>
      >;
      vault_items: Table<
        {
          id: string;
          wedding_id: string;
          owner_id: string;
          kind: string;
          label: string;
          storage_path: string | null;
          file_name: string | null;
          mime_type: string | null;
          created_at: string;
        },
        {
          id?: string;
          wedding_id: string;
          owner_id: string;
          kind: string;
          label: string;
          storage_path?: string | null;
          file_name?: string | null;
          mime_type?: string | null;
        },
        { storage_path?: string | null; file_name?: string | null; mime_type?: string | null; label?: string }
      >;
      brief_sends: Table<
        { wedding_id: string; user_id: string; sent_on: string },
        { wedding_id: string; user_id: string; sent_on: string },
        Record<string, never>
      >;
      quote_intakes: Table<
        {
          id: string;
          wedding_id: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          business_name: string;
          category: string;
          email: string;
          phone: string;
          amount_cents: number | null;
          status: string;
          created_at: string;
        },
        {
          wedding_id: string;
          storage_path: string;
          file_name: string;
          mime_type?: string;
          business_name?: string;
          category?: string;
          email?: string;
          phone?: string;
          amount_cents?: number | null;
          status?: string;
        },
        {
          business_name?: string;
          category?: string;
          email?: string;
          phone?: string;
          amount_cents?: number | null;
          status?: string;
        }
      >;
      wedding_profile: Table<
        { wedding_id: string; facts: Json; updated_at: string },
        { wedding_id: string; facts?: Json; updated_at?: string },
        { facts?: Json; updated_at?: string }
      >;
      profile_field_access: Table<
        { field_key: string; category: string },
        { field_key: string; category: string },
        Record<string, never>
      >;
      vault_shares: Table<
        { item_id: string; vendor_user_id: string; created_at: string },
        { item_id: string; vendor_user_id: string },
        Record<string, never>
      >;
      vendor_referral_codes: Table<
        { vendor_id: string; code: string; created_at: string },
        { vendor_id: string; code: string; created_at?: string },
        { code?: string }
      >;
      vendor_referrals: Table<
        {
          referred_vendor_id: string;
          referrer_vendor_id: string;
          created_at: string;
          subscribed_at: string | null;
          credited_at: string | null;
          credit_cents: number | null;
          stripe_credit_id: string | null;
        },
        { referred_vendor_id: string; referrer_vendor_id: string },
        {
          subscribed_at?: string | null;
          credited_at?: string | null;
          credit_cents?: number | null;
          stripe_credit_id?: string | null;
        }
      >;
      vendor_price_inputs: Table<
        {
          vendor_id: string;
          desired_annual_net_cents: number;
          social_charges_bps: number;
          annual_fixed_costs_cents: number;
          weddings_per_year: number;
          variable_album_cents: number;
          variable_assistant_cents: number;
          variable_lab_cents: number;
          variable_packaging_cents: number;
          variable_shipping_cents: number;
          variable_travel_cents: number;
          updated_at: string;
        },
        {
          vendor_id: string;
          desired_annual_net_cents?: number;
          social_charges_bps?: number;
          annual_fixed_costs_cents?: number;
          weddings_per_year?: number;
          variable_album_cents?: number;
          variable_assistant_cents?: number;
          variable_lab_cents?: number;
          variable_packaging_cents?: number;
          variable_shipping_cents?: number;
          variable_travel_cents?: number;
        },
        {
          desired_annual_net_cents?: number;
          social_charges_bps?: number;
          annual_fixed_costs_cents?: number;
          weddings_per_year?: number;
          variable_album_cents?: number;
          variable_assistant_cents?: number;
          variable_lab_cents?: number;
          variable_packaging_cents?: number;
          variable_shipping_cents?: number;
          variable_travel_cents?: number;
        }
      >;

      quote_catalog_items: Table<
        {
          id: string;
          vendor_id: string;
          title: string;
          description: string;
          unit_price_cents: number;
          default_quantity: number;
          kind: string;
          created_at: string;
        },
        {
          id?: string;
          vendor_id: string;
          title: string;
          description?: string;
          unit_price_cents?: number;
          default_quantity?: number;
          kind?: string;
        },
        {
          title?: string;
          description?: string;
          unit_price_cents?: number;
          default_quantity?: number;
          kind?: string;
        }
      >;
      quote_templates: Table<
        {
          id: string;
          vendor_id: string;
          title: string;
          notes: string;
          legal_mentions: string;
          deposit_kind: string;
          deposit_value: number;
          discount_kind: string;
          discount_value: number;
          validity_days: number;
          created_at: string;
        },
        {
          id?: string;
          vendor_id: string;
          title: string;
          notes?: string;
          legal_mentions?: string;
          deposit_kind?: string;
          deposit_value?: number;
          discount_kind?: string;
          discount_value?: number;
          validity_days?: number;
        },
        {
          title?: string;
          notes?: string;
          legal_mentions?: string;
          deposit_kind?: string;
          deposit_value?: number;
          discount_kind?: string;
          discount_value?: number;
          validity_days?: number;
        }
      >;
      quote_template_lines: Table<
        {
          id: string;
          template_id: string;
          catalog_item_id: string | null;
          kind: string;
          title: string;
          description: string;
          quantity: number;
          unit_price_cents: number;
          discount_percent: number;
          discount_cents: number;
          optional: boolean;
          sort_order: number;
        },
        {
          id?: string;
          template_id: string;
          catalog_item_id?: string | null;
          kind?: string;
          title: string;
          description?: string;
          quantity?: number;
          unit_price_cents?: number;
          discount_percent?: number;
          discount_cents?: number;
          optional?: boolean;
          sort_order?: number;
        },
        Record<string, never>
      >;
      quote_lines: Table<
        {
          id: string;
          quote_id: string;
          catalog_item_id: string | null;
          kind: string;
          title: string;
          description: string;
          quantity: number;
          unit_price_cents: number;
          discount_percent: number;
          discount_cents: number;
          optional: boolean;
          selected: boolean;
          sort_order: number;
          created_at: string;
        },
        {
          id?: string;
          quote_id: string;
          catalog_item_id?: string | null;
          kind?: string;
          title: string;
          description?: string;
          quantity?: number;
          unit_price_cents?: number;
          discount_percent?: number;
          discount_cents?: number;
          optional?: boolean;
          selected?: boolean;
          sort_order?: number;
        },
        { selected?: boolean }
      >;
      vendor_contract_templates: Table<
        { vendor_id: string; title: string; body: string; updated_at: string },
        { vendor_id: string; title?: string; body?: string; updated_at?: string },
        { title?: string; body?: string; updated_at?: string }
      >;
      wedding_contracts: Table<
        {
          id: string;
          wedding_id: string;
          vendor_id: string;
          quote_id: string;
          title: string;
          body: string;
          status: string;
          document_id: string | null;
          signed_document_id: string | null;
          pdf_sha256: string;
          docuseal_submission_id: string;
          payment_link: string;
          sent_at: string | null;
          signed_at: string | null;
          created_at: string;
          updated_at: string;
          proof_id: string | null;
        },
        {
          id?: string;
          wedding_id: string;
          vendor_id: string;
          quote_id: string;
          title?: string;
          body?: string;
          status?: string;
          document_id?: string | null;
          signed_document_id?: string | null;
          pdf_sha256?: string;
          docuseal_submission_id?: string;
          payment_link?: string;
          sent_at?: string | null;
          signed_at?: string | null;
          proof_id?: string | null;
        },
        {
          title?: string;
          body?: string;
          status?: string;
          document_id?: string | null;
          signed_document_id?: string | null;
          pdf_sha256?: string;
          docuseal_submission_id?: string;
          payment_link?: string;
          sent_at?: string | null;
          signed_at?: string | null;
          updated_at?: string;
          proof_id?: string | null;
        }
      >;
      contract_signers: Table<
        {
          id: string;
          contract_id: string;
          wedding_id: string;
          user_id: string | null;
          role: string;
          display_name: string;
          status: string;
          signer_name: string;
          signed_at: string | null;
          signer_ip: string;
          signer_user_agent: string;
          consent_at: string | null;
          docuseal_submitter_id: string;
          created_at: string;
          withdrawal_waiver: boolean;
        },
        {
          id?: string;
          contract_id: string;
          wedding_id: string;
          user_id?: string | null;
          role: string;
          display_name?: string;
          status?: string;
          signer_name?: string;
          docuseal_submitter_id?: string;
        },
        {
          status?: string;
          signer_name?: string;
          signed_at?: string | null;
          signer_ip?: string;
          signer_user_agent?: string;
          consent_at?: string | null;
          withdrawal_waiver?: boolean;
          docuseal_submitter_id?: string;
        }
      >;
      signature_proofs: Table<
        {
          id: string;
          contract_id: string;
          wedding_id: string;
          vendor_id: string;
          method: string;
          pdf_sha256: string;
          signed_pdf_path: string;
          audit_trail: Json;
          withdrawal_waiver: boolean;
          events: Json;
          created_at: string;
        },
        {
          id?: string;
          contract_id: string;
          wedding_id: string;
          vendor_id: string;
          method: string;
          pdf_sha256: string;
          signed_pdf_path: string;
          audit_trail?: Json;
          withdrawal_waiver?: boolean;
          events?: Json;
        },
        Record<string, never>
      >;
    };
    Views: Record<string, never>;
    Functions: {
      create_wedding: {
        Args: {
          p_partner_one: string;
          p_partner_two: string;
          p_wedding_date: string | null;
          p_venue_name: string;
          p_venue_city: string;
          p_partner_one_last?: string;
          p_partner_two_last?: string;
        };
        Returns: string;
      };
      my_profile_slice: { Args: { p_wedding: string }; Returns: Json };
      notify_shift_personal: { Args: { p_wedding: string; p_user: string; p_body: string }; Returns: string };
      due_day_briefs: { Args: { p_day: string }; Returns: { wedding_id: string; user_id: string; email: string }[] };
      rebuild_cashflow: { Args: Record<string, never>; Returns: undefined };
      mark_brief_sent: { Args: { p_wedding: string; p_user: string; p_day: string }; Returns: undefined };
      create_invitation: {
        Args: {
          p_wedding_id: string;
          p_email: string;
          p_role: AppRole;
          p_token: string;
          p_invitee_name?: string;
          p_invitee_trade?: string;
        };
        Returns: Json;
      };
      preview_invitation: {
        Args: { p_token: string };
        Returns: Json;
      };
      accept_invitation: {
        Args: { p_token: string };
        Returns: string;
      };
      notify_couple_quote: {
        Args: { p_wedding_id: string; p_quote_id: string };
        Returns: undefined;
      };
      shift_timeline_slot: {
        Args: { p_slot_id: string; p_new_time: string; p_cascade: boolean };
        Returns: Json;
      };
      post_wedding_alert: {
        Args: { p_wedding_id: string; p_message: string };
        Returns: Json;
      };
      open_couple_demo: {
        Args: Record<string, never>;
        Returns: string;
      };
      leave_couple_preview: {
        Args: { p_wedding_id: string };
        Returns: undefined;
      };
      delete_couple_demo: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      submit_quote_request: {
        Args: {
          p_slug: string;
          p_names: string;
          p_email: string;
          p_phone: string;
          p_wedding_date: string | null;
          p_place: string;
          p_guest_count: number | null;
          p_message: string;
          p_ip: string;
        };
        Returns: string;
      };
      create_manual_lead: {
        Args: {
          p_names: string;
          p_email: string;
          p_phone?: string;
          p_wedding_date?: string | null;
          p_place?: string;
          p_message?: string;
        };
        Returns: string;
      };
      run_due_reminders: {
        Args: Record<string, never>;
        Returns: number;
      };
      record_signature: {
        Args: {
          p_request_id: string;
          p_name: string;
          p_path: string;
          p_ip: string;
          p_user_agent: string;
        };
        Returns: undefined;
      };
      run_deposit_reminders: {
        Args: Record<string, never>;
        Returns: number;
      };
      unsubscribe_reminders: {
        Args: { p_token: string };
        Returns: boolean;
      };
      record_marketing_optout: {
        Args: { p_vendor_id?: string | null };
        Returns: boolean;
      };
      unsubscribe_marketing: {
        Args: { p_token: string; p_vendor_id?: string | null };
        Returns: boolean;
      };
      marketing_is_opted_out: {
        Args: { p_email: string; p_vendor_id?: string | null };
        Returns: boolean;
      };
      flag_review: {
        Args: { p_id: string; p_reason: string; p_comment: string };
        Returns: boolean;
      };
      decide_review: {
        Args: { p_id: string; p_decision: string; p_note?: string };
        Returns: boolean;
      };
      enqueue_product_mail: {
        Args: { p_site: string };
        Returns: number;
      };
      is_wedding_staff: { Args: { p_wedding: string }; Returns: boolean };
      is_wedding_couple: { Args: { wid: string }; Returns: boolean };
      list_sent_invitations: {
        Args: { p_wedding: string };
        Returns: {
          id: string;
          wedding_id: string;
          email: string;
          token: string;
          invited_role: AppRole;
          invited_by: string;
          expires_at: string;
          accepted_at: string | null;
          accepted_by: string | null;
          invitee_name: string;
          invitee_trade: string;
          created_at: string;
          invite_source: string;
        }[];
      };
      staff_wedding_ids: { Args: Record<string, never>; Returns: string[] };
      accept_team_invite: { Args: { p_token: string }; Returns: string };
      open_slots: { Args: { p_slug: string; p_day: string }; Returns: { starts_at: string }[] };
      book_appointment: {
        Args: { p_slug: string; p_name: string; p_email: string; p_starts: string; p_note: string; p_wedding: string | null };
        Returns: string;
      };
      submit_rsvp: { Args: { p_token: string; p_name: string; p_attending: boolean; p_diet: string }; Returns: boolean };
      ensure_calendar_feed: { Args: Record<string, never>; Returns: string };
      rotate_calendar_feed: { Args: Record<string, never>; Returns: string };
      calendar_events: { Args: { p_token: string }; Returns: Json };
      appointment_event: { Args: { p_token: string }; Returns: Json };
      public_site: { Args: { p_slug: string }; Returns: Json };
      claim_mail_outbox: {
        Args: Record<string, never>;
        Returns: {
          id: string;
          kind: string;
          to_email: string;
          subject: string;
          heading: string;
          body: string;
          button_label: string;
          button_url: string;
          unsubscribe_token: string | null;
          created_at: string;
          sent_at: string | null;
        }[];
      };
      assign_timeline_step: { Args: { p_slot: string; p_user: string }; Returns: undefined };
      clear_timeline_step: { Args: { p_slot: string; p_user: string }; Returns: undefined };
      mark_step_ready: { Args: { p_slot: string }; Returns: Json };
      set_rain_plan: { Args: { p_wedding: string; p_active: boolean }; Returns: string };
      note_couple_change: { Args: { p_wedding: string; p_body: string }; Returns: string };
      retract_couple_note: { Args: { p_id: string }; Returns: undefined };
      due_weather_weddings: {
        Args: Record<string, never>;
        Returns: {
          wedding_id: string;
          wedding_date: string;
          place: string;
          latitude: number | null;
          longitude: number | null;
          rain_mm: number;
          rain_probability: number;
          wind_kmh: number;
        }[];
      };
      record_weather_alert: { Args: { p_wedding: string; p_body: string }; Returns: undefined };
      set_venue_point: { Args: { p_wedding: string; p_lat: number; p_lng: number }; Returns: undefined };
      record_reco_click: { Args: { p_token: string }; Returns: string | null };
      attribute_quote: { Args: { p_lead: string; p_token: string }; Returns: undefined };
      create_couple_wedding: {
        Args: {
          p_partner_one: string;
          p_partner_two: string;
          p_wedding_date: string;
          p_city: string;
          p_partner_one_last?: string;
          p_partner_two_last?: string;
        };
        Returns: string;
      };
      choose_vendor_plan: { Args: { p_plan: string }; Returns: string };
      founder_paying_count: { Args: Record<string, never>; Returns: number };
      claim_founder_seat: { Args: { p_vendor_id: string }; Returns: boolean };
      ensure_vendor_referral_code: { Args: Record<string, never>; Returns: string };
      lookup_referral_code: { Args: { p_code: string }; Returns: boolean };
      claim_referral_code: { Args: { p_code: string }; Returns: string };
      set_intended_vendor_plan: { Args: { p_plan: string }; Returns: string };
      mark_admin_notices_seen: { Args: Record<string, never>; Returns: undefined };
      lookup_tester_invite: {
        Args: { p_token: string };
        Returns: { email: string; first_name: string; last_name: string; trade: string; plan: string }[];
      };
      revoke_tester_grant: { Args: { p_id: string }; Returns: undefined };
      activate_tester_grant: { Args: { p_id: string }; Returns: undefined };
      mark_grant_notices_seen: { Args: Record<string, never>; Returns: undefined };
      decline_invitation: { Args: { p_token: string }; Returns: undefined };
      merge_weddings: { Args: { p_keep: string; p_drop: string }; Returns: string };
      my_pending_invitations: {
        Args: Record<string, never>;
        Returns: { token: string; invited_role: string; title: string }[];
      };
      create_tester_grant: {
        Args: {
          p_email: string;
          p_first_name: string;
          p_last_name: string;
          p_trade: string;
          p_plan: string;
          p_discount: number;
          p_grant_type?: string;
        };
        Returns: string;
      };
      wedding_vendor_id: { Args: { p_wedding: string; p_user: string }; Returns: string };
      can_compose_photo_groups: { Args: { wid: string }; Returns: boolean };
      mark_photo_group_called: { Args: { p_group: string }; Returns: undefined };
      issue_invoice_from_quote: { Args: { p_quote: string }; Returns: string };
      unread_message_count: { Args: Record<string, never>; Returns: number };
      add_wedding_document_request: {
        Args: { p_wedding: string; p_title: string; p_note: string; p_required: boolean; p_due: string | null };
        Returns: string;
      };
      submit_document_request: { Args: { p_id: string; p_path: string; p_name: string }; Returns: undefined };
      review_document_request: { Args: { p_id: string; p_status: string; p_note: string }; Returns: undefined };
      create_contract_draft_on_accept: { Args: { p_quote_id: string }; Returns: string };
      respond_to_quote: { Args: { p_id: string; p_accept: boolean; p_reason: string }; Returns: undefined };
      respond_to_quote_with_options: { Args: { p_id: string; p_accept: boolean; p_reason: string; p_selected: string[] }; Returns: undefined };
      record_contract_signature: { Args: { p_contract_id: string; p_name: string; p_ip: string; p_user_agent: string; p_withdrawal_waiver?: boolean }; Returns: string };
      replace_vendor_vault_file: { Args: { p_id: string; p_path: string; p_name: string; p_mime: string }; Returns: undefined };
      share_vendor_vault: { Args: { p_file: string; p_wedding: string; p_couple: boolean; p_users: string[] }; Returns: undefined };
      is_admin: { Args: Record<string, never>; Returns: boolean };
      undo_timeline_shift: {
        Args: {
          p_slot_id: string;
          p_previous_time: string;
          p_notification_id: string;
          p_cascade: boolean;
          p_minutes: number;
        };
        Returns: undefined;
      };
      consume_assistant_turn: { Args: { p_limit: number }; Returns: number };
      wedding_directory: {
        Args: { p_wedding_id: string };
        Returns: {
          user_id: string;
          member_role: string;
          full_name: string;
          business_name: string | null;
          category: string | null;
          phone: string | null;
          email: string | null;
        }[];
      };
      wedding_vendor_logos: {
        Args: { p_wedding_id: string };
        Returns: {
          user_id: string;
          logo_path: string | null;
        }[];
      };
    };
  };
};

export type Tables<Name extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][Name]["Row"];
