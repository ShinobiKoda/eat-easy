export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          created_at: string
          id: string
          is_default: boolean
          label: string
          latitude: number | null
          line: string
          longitude: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          latitude?: number | null
          line: string
          longitude?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          latitude?: number | null
          line?: string
          longitude?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_redemptions: {
        Row: {
          coupon_id: string
          created_at: string
          id: string
          order_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_id: string
          created_at?: string
          id?: string
          order_id: string
          user_id: string
        }
        Update: {
          coupon_id?: string
          created_at?: string
          id?: string
          order_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_redemptions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_redemptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          amount_off_kobo: number
          code: string
          created_at: string
          description: string
          expires_at: string
          id: string
          kind: Database["public"]["Enums"]["coupon_kind"]
          max_discount_kobo: number | null
          min_subtotal_kobo: number
          percent_off: number
          reward_key: string | null
          starts_at: string
          usage_limit: number | null
          used_count: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_off_kobo?: number
          code: string
          created_at?: string
          description: string
          expires_at: string
          id?: string
          kind: Database["public"]["Enums"]["coupon_kind"]
          max_discount_kobo?: number | null
          min_subtotal_kobo?: number
          percent_off?: number
          reward_key?: string | null
          starts_at?: string
          usage_limit?: number | null
          used_count?: number
          user_id?: string | null
        }
        Update: {
          amount_off_kobo?: number
          code?: string
          created_at?: string
          description?: string
          expires_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["coupon_kind"]
          max_discount_kobo?: number | null
          min_subtotal_kobo?: number
          percent_off?: number
          reward_key?: string | null
          starts_at?: string
          usage_limit?: number | null
          used_count?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupons_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dish_reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          menu_item_id: string
          order_id: string
          rating: number
          reviewer_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          menu_item_id: string
          order_id: string
          rating: number
          reviewer_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          menu_item_id?: string
          order_id?: string
          rating?: number
          reviewer_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dish_reviews_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dish_reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dish_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          menu_item_id: string | null
          restaurant_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          menu_item_id?: string | null
          restaurant_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          menu_item_id?: string | null
          restaurant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_session_items: {
        Row: {
          created_at: string
          id: string
          member_name: string
          menu_item_id: string
          note: string | null
          option_ids: string[]
          quantity: number
          session_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          member_name: string
          menu_item_id: string
          note?: string | null
          option_ids?: string[]
          quantity: number
          session_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          member_name?: string
          menu_item_id?: string
          note?: string | null
          option_ids?: string[]
          quantity?: number
          session_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_session_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_session_items_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "group_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_session_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_session_members: {
        Row: {
          display_name: string
          joined_at: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          display_name: string
          joined_at?: string
          session_id: string
          user_id: string
        }
        Update: {
          display_name?: string
          joined_at?: string
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_session_members_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "group_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_session_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_sessions: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          host_user_id: string
          id: string
          restaurant_id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at?: string
          host_user_id: string
          id?: string
          restaurant_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          host_user_id?: string
          id?: string
          restaurant_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_sessions_host_user_id_fkey"
            columns: ["host_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_sessions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_categories: {
        Row: {
          id: string
          name: string
          restaurant_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          restaurant_id: string
          sort_order?: number
        }
        Update: {
          id?: string
          name?: string
          restaurant_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "menu_categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_item_options: {
        Row: {
          id: string
          is_available: boolean
          menu_item_id: string
          name: string
          price_kobo: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_available?: boolean
          menu_item_id: string
          name: string
          price_kobo?: number
          sort_order?: number
        }
        Update: {
          id?: string
          is_available?: boolean
          menu_item_id?: string
          name?: string
          price_kobo?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "menu_item_options_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          category_id: string | null
          created_at: string
          cuisine: string | null
          description: string | null
          id: string
          image_url: string | null
          ingredients: string[]
          is_available: boolean
          method: string[]
          name: string
          nutrition: NonNullable<Json>
          price_kobo: number
          rating: number
          restaurant_id: string
          review_count: number
          seed_rating: number
          seed_review_count: number
          slug: string
          source_url: string | null
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          cuisine?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          ingredients?: string[]
          is_available?: boolean
          method?: string[]
          name: string
          nutrition?: NonNullable<Json>
          price_kobo: number
          rating?: number
          restaurant_id: string
          review_count?: number
          seed_rating?: number
          seed_review_count?: number
          slug: string
          source_url?: string | null
          tags?: string[]
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          cuisine?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          ingredients?: string[]
          is_available?: boolean
          method?: string[]
          name?: string
          nutrition?: NonNullable<Json>
          price_kobo?: number
          rating?: number
          restaurant_id?: string
          review_count?: number
          seed_rating?: number
          seed_review_count?: number
          slug?: string
          source_url?: string | null
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "menu_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor_id: string | null
          created_at: string
          id: number
          note: string | null
          order_id: string
          status: Database["public"]["Enums"]["order_status"]
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: never
          note?: string | null
          order_id: string
          status: Database["public"]["Enums"]["order_status"]
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: never
          note?: string | null
          order_id?: string
          status?: Database["public"]["Enums"]["order_status"]
        }
        Relationships: [
          {
            foreignKeyName: "order_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          image_url: string | null
          line_total_kobo: number
          menu_item_id: string | null
          name: string
          options: NonNullable<Json>
          order_id: string
          quantity: number
          unit_price_kobo: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          image_url?: string | null
          line_total_kobo: number
          menu_item_id?: string | null
          name: string
          options?: NonNullable<Json>
          order_id: string
          quantity: number
          unit_price_kobo: number
        }
        Update: {
          id?: string
          image_url?: string | null
          line_total_kobo?: number
          menu_item_id?: string | null
          name?: string
          options?: NonNullable<Json>
          order_id?: string
          quantity?: number
          unit_price_kobo?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          coupon_id: string | null
          created_at: string
          currency: string
          delivery_address: string | null
          discount_kobo: number
          guest_email: string | null
          guest_name: string | null
          guest_token: string | null
          id: string
          notes: string | null
          paid_at: string | null
          payment_url: string | null
          ready_email_sent_at: string | null
          receipt_email_sent_at: string | null
          reference: string
          restaurant_id: string
          scheduled_for: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal_kobo: number
          tax_kobo: number
          tip_kobo: number
          total_kobo: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          coupon_id?: string | null
          created_at?: string
          currency: string
          delivery_address?: string | null
          discount_kobo?: number
          guest_email?: string | null
          guest_name?: string | null
          guest_token?: string | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_url?: string | null
          ready_email_sent_at?: string | null
          receipt_email_sent_at?: string | null
          reference: string
          restaurant_id: string
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_kobo: number
          tax_kobo?: number
          tip_kobo?: number
          total_kobo: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          coupon_id?: string | null
          created_at?: string
          currency?: string
          delivery_address?: string | null
          discount_kobo?: number
          guest_email?: string | null
          guest_name?: string | null
          guest_token?: string | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_url?: string | null
          ready_email_sent_at?: string | null
          receipt_email_sent_at?: string | null
          reference?: string
          restaurant_id?: string
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_kobo?: number
          tax_kobo?: number
          tip_kobo?: number
          total_kobo?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_kobo: number
          card_brand: string | null
          card_last4: string | null
          channel: string | null
          created_at: string
          currency: string
          id: string
          order_id: string
          provider: string
          raw: Json | null
          reference: string
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_kobo: number
          card_brand?: string | null
          card_last4?: string | null
          channel?: string | null
          created_at?: string
          currency: string
          id?: string
          order_id: string
          provider?: string
          raw?: Json | null
          reference: string
          status: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Update: {
          amount_kobo?: number
          card_brand?: string | null
          card_last4?: string | null
          channel?: string | null
          created_at?: string
          currency?: string
          id?: string
          order_id?: string
          provider?: string
          raw?: Json | null
          reference?: string
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          allergens: string[]
          avatar_url: string | null
          created_at: string
          dietary_tags: string[]
          email: string
          full_name: string | null
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allergens?: string[]
          avatar_url?: string | null
          created_at?: string
          dietary_tags?: string[]
          email: string
          full_name?: string | null
          id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          allergens?: string[]
          avatar_url?: string | null
          created_at?: string
          dietary_tags?: string[]
          email?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          hits: number
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          hits?: number
          key: string
          window_start?: string
        }
        Update: {
          hits?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      recommendations: {
        Row: {
          budget: string
          created_at: string
          id: string
          menu_item_ids: string[]
          mode: string
          moods: string[]
          party_size: string
          preferences: string[]
          reasoning: string | null
          restaurant_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          budget: string
          created_at?: string
          id?: string
          menu_item_ids?: string[]
          mode?: string
          moods?: string[]
          party_size: string
          preferences?: string[]
          reasoning?: string | null
          restaurant_id?: string | null
          user_id: string
        }
        Update: {
          budget?: string
          created_at?: string
          id?: string
          menu_item_ids?: string[]
          mode?: string
          moods?: string[]
          party_size?: string
          preferences?: string[]
          reasoning?: string | null
          restaurant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendations_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          address: string
          created_at: string
          currency: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          latitude: number | null
          longitude: number | null
          name: string
          slug: string
          tax_rate_bps: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          name: string
          slug: string
          tax_rate_bps?: number
          updated_at?: string
        }
        Update: {
          address?: string
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          name?: string
          slug?: string
          tax_rate_bps?: number
          updated_at?: string
        }
        Relationships: []
      }
      reward_accounts: {
        Row: {
          current_streak_weeks: number
          last_streak_week: string | null
          lifetime_points: number
          longest_streak_weeks: number
          lucky_day_of_week: number | null
          lucky_day_updated_at: string | null
          points_balance: number
          updated_at: string
          user_id: string
          welcome_seen_at: string | null
        }
        ComputedFields: never
        Insert: {
          current_streak_weeks?: number
          last_streak_week?: string | null
          lifetime_points?: number
          longest_streak_weeks?: number
          lucky_day_of_week?: number | null
          lucky_day_updated_at?: string | null
          points_balance?: number
          updated_at?: string
          user_id: string
          welcome_seen_at?: string | null
        }
        Update: {
          current_streak_weeks?: number
          last_streak_week?: string | null
          lifetime_points?: number
          longest_streak_weeks?: number
          lucky_day_of_week?: number | null
          lucky_day_updated_at?: string | null
          points_balance?: number
          updated_at?: string
          user_id?: string
          welcome_seen_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reward_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_tiers: {
        Row: {
          amount_off_kobo: number
          description: string
          id: string
          is_active: boolean
          min_subtotal_kobo: number
          name: string
          points_cost: number
          sort_order: number
          valid_days: number
        }
        ComputedFields: never
        Insert: {
          amount_off_kobo: number
          description: string
          id: string
          is_active?: boolean
          min_subtotal_kobo?: number
          name: string
          points_cost: number
          sort_order?: number
          valid_days?: number
        }
        Update: {
          amount_off_kobo?: number
          description?: string
          id?: string
          is_active?: boolean
          min_subtotal_kobo?: number
          name?: string
          points_cost?: number
          sort_order?: number
          valid_days?: number
        }
        Relationships: []
      }
      reward_transactions: {
        Row: {
          coupon_id: string | null
          created_at: string
          description: string
          id: string
          idempotency_key: string | null
          kind: string
          order_id: string | null
          points: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_id?: string | null
          created_at?: string
          description: string
          id?: string
          idempotency_key?: string | null
          kind: string
          order_id?: string | null
          points: number
          user_id: string
        }
        Update: {
          coupon_id?: string | null
          created_at?: string
          description?: string
          id?: string
          idempotency_key?: string | null
          kind?: string
          order_id?: string | null
          points?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_transactions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_dashboard: { Args: { p_days?: number }; Returns: Json }
      advance_order_status: {
        Args: {
          p_order_id: string
          p_status: Database["public"]["Enums"]["order_status"]
        }
        Returns: {
          coupon_id: string | null
          created_at: string
          currency: string
          delivery_address: string | null
          discount_kobo: number
          guest_email: string | null
          guest_name: string | null
          guest_token: string | null
          id: string
          notes: string | null
          paid_at: string | null
          payment_url: string | null
          ready_email_sent_at: string | null
          receipt_email_sent_at: string | null
          reference: string
          restaurant_id: string
          scheduled_for: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal_kobo: number
          tax_kobo: number
          tip_kobo: number
          total_kobo: number
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      award_order_points: { Args: { p_order_id: string }; Returns: number }
      cancel_guest_order: {
        Args: { p_guest_token: string; p_order_id: string }
        Returns: {
          coupon_id: string | null
          created_at: string
          currency: string
          delivery_address: string | null
          discount_kobo: number
          guest_email: string | null
          guest_name: string | null
          guest_token: string | null
          id: string
          notes: string | null
          paid_at: string | null
          payment_url: string | null
          ready_email_sent_at: string | null
          receipt_email_sent_at: string | null
          reference: string
          restaurant_id: string
          scheduled_for: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal_kobo: number
          tax_kobo: number
          tip_kobo: number
          total_kobo: number
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_my_order: {
        Args: { p_order_id: string }
        Returns: {
          coupon_id: string | null
          created_at: string
          currency: string
          delivery_address: string | null
          discount_kobo: number
          guest_email: string | null
          guest_name: string | null
          guest_token: string | null
          id: string
          notes: string | null
          paid_at: string | null
          payment_url: string | null
          ready_email_sent_at: string | null
          receipt_email_sent_at: string | null
          reference: string
          restaurant_id: string
          scheduled_for: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal_kobo: number
          tax_kobo: number
          tip_kobo: number
          total_kobo: number
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_group_session: {
        Args: { p_restaurant_id: string; p_title?: string }
        Returns: {
          code: string
          created_at: string
          expires_at: string
          host_user_id: string
          id: string
          restaurant_id: string
          status: string
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "group_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      delete_address: { Args: { p_address_id: string }; Returns: undefined }
      dismiss_welcome_popup: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      evaluate_coupon: {
        Args: { p_code: string; p_subtotal_kobo: number; p_user_id: string }
        Returns: Record<string, unknown>
      }
      grant_milestone_rewards: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_group_member: { Args: { p_session_id: string }; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      join_group_session: {
        Args: { p_code: string }
        Returns: {
          code: string
          created_at: string
          expires_at: string
          host_user_id: string
          id: string
          restaurant_id: string
          status: string
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "group_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_order_paid: {
        Args: {
          p_amount_kobo: number
          p_card_brand?: string
          p_card_last4?: string
          p_channel?: string
          p_currency: string
          p_raw?: Json
          p_reference: string
        }
        Returns: {
          coupon_id: string | null
          created_at: string
          currency: string
          delivery_address: string | null
          discount_kobo: number
          guest_email: string | null
          guest_name: string | null
          guest_token: string | null
          id: string
          notes: string | null
          paid_at: string | null
          payment_url: string | null
          ready_email_sent_at: string | null
          receipt_email_sent_at: string | null
          reference: string
          restaurant_id: string
          scheduled_for: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal_kobo: number
          tax_kobo: number
          tip_kobo: number
          total_kobo: number
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_order_payment_failed: {
        Args: { p_reference: string }
        Returns: undefined
      }
      my_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      place_guest_order: {
        Args: {
          p_coupon_code?: string
          p_delivery_address?: string
          p_guest_email: string
          p_guest_name?: string
          p_items: Json
          p_notes?: string
          p_restaurant_id: string
          p_scheduled_for?: string
          p_tip_kobo?: number
        }
        Returns: {
          coupon_id: string | null
          created_at: string
          currency: string
          delivery_address: string | null
          discount_kobo: number
          guest_email: string | null
          guest_name: string | null
          guest_token: string | null
          id: string
          notes: string | null
          paid_at: string | null
          payment_url: string | null
          ready_email_sent_at: string | null
          receipt_email_sent_at: string | null
          reference: string
          restaurant_id: string
          scheduled_for: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal_kobo: number
          tax_kobo: number
          tip_kobo: number
          total_kobo: number
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      place_order: {
        Args: {
          p_address_id?: string
          p_coupon_code?: string
          p_items: Json
          p_notes?: string
          p_restaurant_id: string
          p_scheduled_for?: string
          p_tip_kobo?: number
        }
        Returns: {
          coupon_id: string | null
          created_at: string
          currency: string
          delivery_address: string | null
          discount_kobo: number
          guest_email: string | null
          guest_name: string | null
          guest_token: string | null
          id: string
          notes: string | null
          paid_at: string | null
          payment_url: string | null
          ready_email_sent_at: string | null
          receipt_email_sent_at: string | null
          reference: string
          restaurant_id: string
          scheduled_for: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal_kobo: number
          tax_kobo: number
          tip_kobo: number
          total_kobo: number
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      price_lines: {
        Args: { p_items: Json; p_restaurant_id: string }
        Returns: {
          image_url: string
          menu_item_id: string
          name: string
          options: Json
          quantity: number
          unit_price_kobo: number
        }[]
      }
      quote_guest_order: {
        Args: {
          p_coupon_code?: string
          p_items: Json
          p_restaurant_id: string
          p_tip_kobo?: number
        }
        Returns: Json
      }
      quote_order: {
        Args: {
          p_coupon_code?: string
          p_items: Json
          p_restaurant_id: string
          p_tip_kobo?: number
        }
        Returns: Json
      }
      random_code: { Args: { p_length: number }; Returns: string }
      rate_limit_hit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: {
          allowed: boolean
          remaining: number
          reset_at: string
        }[]
      }
      redeem_points_for_coupon: {
        Args: { p_tier_id: string }
        Returns: {
          amount_off_kobo: number
          code: string
          created_at: string
          description: string
          expires_at: string
          id: string
          kind: Database["public"]["Enums"]["coupon_kind"]
          max_discount_kobo: number | null
          min_subtotal_kobo: number
          percent_off: number
          reward_key: string | null
          starts_at: string
          usage_limit: number | null
          used_count: number
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "coupons"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_address: {
        Args: {
          p_id?: string
          p_is_default?: boolean
          p_label?: string
          p_line?: string
        }
        Returns: {
          created_at: string
          id: string
          is_default: boolean
          label: string
          latitude: number | null
          line: string
          longitude: number | null
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "addresses"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_default_address: {
        Args: { p_address_id: string }
        Returns: {
          created_at: string
          id: string
          is_default: boolean
          label: string
          latitude: number | null
          line: string
          longitude: number | null
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "addresses"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_lucky_day: {
        Args: { p_day: number }
        Returns: {
          current_streak_weeks: number
          last_streak_week: string | null
          lifetime_points: number
          longest_streak_weeks: number
          lucky_day_of_week: number | null
          lucky_day_updated_at: string | null
          points_balance: number
          updated_at: string
          user_id: string
          welcome_seen_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reward_accounts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_user_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"]
          p_user_id: string
        }
        Returns: {
          allergens: string[]
          avatar_url: string | null
          created_at: string
          dietary_tags: string[]
          email: string
          full_name: string | null
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      upsert_dish_review: {
        Args: { p_comment?: string; p_menu_item_id: string; p_rating: number }
        Returns: {
          comment: string | null
          created_at: string
          id: string
          menu_item_id: string
          order_id: string
          rating: number
          reviewer_name: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "dish_reviews"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "customer" | "staff" | "admin"
      coupon_kind: "welcome" | "milestone" | "promo" | "free_item" | "points"
      order_status:
        | "pending_payment"
        | "paid"
        | "preparing"
        | "ready"
        | "completed"
        | "cancelled"
        | "payment_failed"
      payment_status: "pending" | "success" | "failed" | "refunded"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["customer", "staff", "admin"],
      coupon_kind: ["welcome", "milestone", "promo", "free_item", "points"],
      order_status: [
        "pending_payment",
        "paid",
        "preparing",
        "ready",
        "completed",
        "cancelled",
        "payment_failed",
      ],
      payment_status: ["pending", "success", "failed", "refunded"],
    },
  },
} as const
