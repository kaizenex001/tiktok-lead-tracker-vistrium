
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {

  "public": {
          Tables: {
            "audit_events": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_type": string,"after_redacted": Json | null,"before_redacted": Json | null,"entity_id": string | null,"id": string,"occurred_at": string,"request_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_type": string,"after_redacted"?: Json | null,"before_redacted"?: Json | null,"entity_id"?: string | null,"id"?: string,"occurred_at"?: string,"request_id": string,"workspace_id": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_type"?: string,"after_redacted"?: Json | null,"before_redacted"?: Json | null,"entity_id"?: string | null,"id"?: string,"occurred_at"?: string,"request_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_events_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"candidates": {
                  Row: {
                    "created_at": string,"gate_result": boolean | null,"id": string,"job_id": string,"payload": NonNullable<Json>,"rejection_reason": string | null,"review_state": Database["public"]['Enums']["review_state"],"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"gate_result"?: boolean | null,"id"?: string,"job_id": string,"payload": NonNullable<Json>,"rejection_reason"?: string | null,"review_state"?: Database["public"]['Enums']["review_state"],"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"gate_result"?: boolean | null,"id"?: string,"job_id"?: string,"payload"?: NonNullable<Json>,"rejection_reason"?: string | null,"review_state"?: Database["public"]['Enums']["review_state"],"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "candidates_workspace_id_job_id_fkey"
      columns: ["workspace_id","job_id"]
isOneToOne: false
      referencedRelation: "crawl_jobs"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"contact_events": {
                  Row: {
                    "actor_id": string,"id": string,"lead_id": string,"new_status": Database["public"]['Enums']["contact_status"],"notes": string | null,"occurred_at": string,"old_status": Database["public"]['Enums']["contact_status"],"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id": string,"id"?: string,"lead_id": string,"new_status": Database["public"]['Enums']["contact_status"],"notes"?: string | null,"occurred_at"?: string,"old_status": Database["public"]['Enums']["contact_status"],"workspace_id": string
                  }
                  Update: {
                    "actor_id"?: string,"id"?: string,"lead_id"?: string,"new_status"?: Database["public"]['Enums']["contact_status"],"notes"?: string | null,"occurred_at"?: string,"old_status"?: Database["public"]['Enums']["contact_status"],"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contact_events_workspace_id_lead_id_fkey"
      columns: ["workspace_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"crawl_jobs": {
                  Row: {
                    "attempts": number,"created_at": string,"created_by": string,"error_code": string | null,"id": string,"idempotency_key": string,"input_url": string,"job_status": Database["public"]['Enums']["crawl_job_status"],"next_run_at": string | null,"progress": number,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"created_at"?: string,"created_by": string,"error_code"?: string | null,"id"?: string,"idempotency_key": string,"input_url": string,"job_status"?: Database["public"]['Enums']["crawl_job_status"],"next_run_at"?: string | null,"progress"?: number,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "attempts"?: number,"created_at"?: string,"created_by"?: string,"error_code"?: string | null,"id"?: string,"idempotency_key"?: string,"input_url"?: string,"job_status"?: Database["public"]['Enums']["crawl_job_status"],"next_run_at"?: string | null,"progress"?: number,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "crawl_jobs_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"crawl_pages": {
                  Row: {
                    "hash": string | null,"id": string,"job_id": string,"observed_at": string,"status": string,"url": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hash"?: string | null,"id"?: string,"job_id": string,"observed_at": string,"status": string,"url": string,"workspace_id": string
                  }
                  Update: {
                    "hash"?: string | null,"id"?: string,"job_id"?: string,"observed_at"?: string,"status"?: string,"url"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "crawl_pages_workspace_id_job_id_fkey"
      columns: ["workspace_id","job_id"]
isOneToOne: false
      referencedRelation: "crawl_jobs"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"keyword_rules": {
                  Row: {
                    "category": string,"created_at": string,"enabled": boolean,"id": string,"locale": string,"negative_flag": boolean,"phrase": string,"rule_version": string,"weight": number,"workspace_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"enabled"?: boolean,"id"?: string,"locale"?: string,"negative_flag"?: boolean,"phrase": string,"rule_version": string,"weight": number,"workspace_id"?: string | null
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"enabled"?: boolean,"id"?: string,"locale"?: string,"negative_flag"?: boolean,"phrase"?: string,"rule_version"?: string,"weight"?: number,"workspace_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "keyword_rules_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"lead_contacts": {
                  Row: {
                    "channel": Database["public"]['Enums']["contact_channel"],"created_at": string,"display_value": string,"id": string,"last_checked_at": string | null,"lead_id": string,"normalized_value": string,"observed_at": string,"opt_out_at": string | null,"role": Database["public"]['Enums']["contact_role"],"role_confidence": number | null,"source_id": string,"verification_state": Database["public"]['Enums']["verification_state"],"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel": Database["public"]['Enums']["contact_channel"],"created_at"?: string,"display_value": string,"id"?: string,"last_checked_at"?: string | null,"lead_id": string,"normalized_value": string,"observed_at": string,"opt_out_at"?: string | null,"role"?: Database["public"]['Enums']["contact_role"],"role_confidence"?: number | null,"source_id": string,"verification_state"?: Database["public"]['Enums']["verification_state"],"workspace_id": string
                  }
                  Update: {
                    "channel"?: Database["public"]['Enums']["contact_channel"],"created_at"?: string,"display_value"?: string,"id"?: string,"last_checked_at"?: string | null,"lead_id"?: string,"normalized_value"?: string,"observed_at"?: string,"opt_out_at"?: string | null,"role"?: Database["public"]['Enums']["contact_role"],"role_confidence"?: number | null,"source_id"?: string,"verification_state"?: Database["public"]['Enums']["verification_state"],"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_contacts_workspace_id_lead_id_fkey"
      columns: ["workspace_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "lead_contacts_workspace_id_source_id_fkey"
      columns: ["workspace_id","source_id"]
isOneToOne: false
      referencedRelation: "lead_sources"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"lead_evidence": {
                  Row: {
                    "context": string | null,"created_at": string,"id": string,"lead_id": string,"matched_text": string,"observed_at": string,"rule_id": string | null,"source_id": string,"weight": number,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "context"?: string | null,"created_at"?: string,"id"?: string,"lead_id": string,"matched_text": string,"observed_at": string,"rule_id"?: string | null,"source_id": string,"weight": number,"workspace_id": string
                  }
                  Update: {
                    "context"?: string | null,"created_at"?: string,"id"?: string,"lead_id"?: string,"matched_text"?: string,"observed_at"?: string,"rule_id"?: string | null,"source_id"?: string,"weight"?: number,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_evidence_rule_fk"
      columns: ["rule_id"]
isOneToOne: false
      referencedRelation: "keyword_rules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lead_evidence_workspace_id_lead_id_fkey"
      columns: ["workspace_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "lead_evidence_workspace_id_source_id_fkey"
      columns: ["workspace_id","source_id"]
isOneToOne: false
      referencedRelation: "lead_sources"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"lead_locations": {
                  Row: {
                    "admin1": string | null,"admin2": string | null,"city": string | null,"country_code": string | null,"created_at": string,"geocoder": string | null,"id": string,"is_primary": boolean,"lat": number | null,"lead_id": string,"lng": number | null,"postal_code": string | null,"precision": Database["public"]['Enums']["location_precision"],"public_business_address": string | null,"region_group": string | null,"source_id": string | null,"verified_at": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin1"?: string | null,"admin2"?: string | null,"city"?: string | null,"country_code"?: string | null,"created_at"?: string,"geocoder"?: string | null,"id"?: string,"is_primary"?: boolean,"lat"?: number | null,"lead_id": string,"lng"?: number | null,"postal_code"?: string | null,"precision"?: Database["public"]['Enums']["location_precision"],"public_business_address"?: string | null,"region_group"?: string | null,"source_id"?: string | null,"verified_at"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "admin1"?: string | null,"admin2"?: string | null,"city"?: string | null,"country_code"?: string | null,"created_at"?: string,"geocoder"?: string | null,"id"?: string,"is_primary"?: boolean,"lat"?: number | null,"lead_id"?: string,"lng"?: number | null,"postal_code"?: string | null,"precision"?: Database["public"]['Enums']["location_precision"],"public_business_address"?: string | null,"region_group"?: string | null,"source_id"?: string | null,"verified_at"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_locations_workspace_id_lead_id_fkey"
      columns: ["workspace_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "lead_locations_workspace_id_source_id_fkey"
      columns: ["workspace_id","source_id"]
isOneToOne: false
      referencedRelation: "lead_sources"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"lead_sources": {
                  Row: {
                    "canonical_url": string,"content_hash": string | null,"created_at": string,"excerpt": string | null,"fetch_status": string,"id": string,"lead_id": string,"observed_at": string,"source_type": string,"url": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "canonical_url": string,"content_hash"?: string | null,"created_at"?: string,"excerpt"?: string | null,"fetch_status": string,"id"?: string,"lead_id": string,"observed_at": string,"source_type": string,"url": string,"workspace_id": string
                  }
                  Update: {
                    "canonical_url"?: string,"content_hash"?: string | null,"created_at"?: string,"excerpt"?: string | null,"fetch_status"?: string,"id"?: string,"lead_id"?: string,"observed_at"?: string,"source_type"?: string,"url"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_sources_workspace_id_lead_id_fkey"
      columns: ["workspace_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"leads": {
                  Row: {
                    "agency_score": number,"archived_at": string | null,"brand_score": number,"canonical_domain": string | null,"classification_version": string,"contact_score": number,"created_at": string,"description": string | null,"display_name": string,"id": string,"last_verified_at": string | null,"partner_status": Database["public"]['Enums']["evidence_status"],"primary_social_url": string | null,"primary_type": Database["public"]['Enums']["lead_type"],"review_state": Database["public"]['Enums']["review_state"],"shop_presence_status": Database["public"]['Enums']["evidence_status"],"status": Database["public"]['Enums']["contact_status"],"updated_at": string,"version": number,"website_url": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agency_score"?: number,"archived_at"?: string | null,"brand_score"?: number,"canonical_domain"?: string | null,"classification_version": string,"contact_score"?: number,"created_at"?: string,"description"?: string | null,"display_name": string,"id"?: string,"last_verified_at"?: string | null,"partner_status"?: Database["public"]['Enums']["evidence_status"],"primary_social_url"?: string | null,"primary_type"?: Database["public"]['Enums']["lead_type"],"review_state"?: Database["public"]['Enums']["review_state"],"shop_presence_status"?: Database["public"]['Enums']["evidence_status"],"status"?: Database["public"]['Enums']["contact_status"],"updated_at"?: string,"version"?: number,"website_url"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "agency_score"?: number,"archived_at"?: string | null,"brand_score"?: number,"canonical_domain"?: string | null,"classification_version"?: string,"contact_score"?: number,"created_at"?: string,"description"?: string | null,"display_name"?: string,"id"?: string,"last_verified_at"?: string | null,"partner_status"?: Database["public"]['Enums']["evidence_status"],"primary_social_url"?: string | null,"primary_type"?: Database["public"]['Enums']["lead_type"],"review_state"?: Database["public"]['Enums']["review_state"],"shop_presence_status"?: Database["public"]['Enums']["evidence_status"],"status"?: Database["public"]['Enums']["contact_status"],"updated_at"?: string,"version"?: number,"website_url"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "leads_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"suppression_list": {
                  Row: {
                    "channel": Database["public"]['Enums']["contact_channel"],"created_at": string,"created_by": string,"id": string,"normalized_value": string,"reason": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel": Database["public"]['Enums']["contact_channel"],"created_at"?: string,"created_by": string,"id"?: string,"normalized_value": string,"reason": string,"workspace_id": string
                  }
                  Update: {
                    "channel"?: Database["public"]['Enums']["contact_channel"],"created_at"?: string,"created_by"?: string,"id"?: string,"normalized_value"?: string,"reason"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "suppression_list_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_members": {
                  Row: {
                    "created_at": string,"role": Database["public"]['Enums']["workspace_role"],"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["workspace_role"],"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["workspace_role"],"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_members_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_preferences": {
                  Row: {
                    "daily_crawl_limit": number,"retention_days": number,"settings": NonNullable<Json>,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "daily_crawl_limit"?: number,"retention_days"?: number,"settings"?: NonNullable<Json>,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "daily_crawl_limit"?: number,"retention_days"?: number,"settings"?: NonNullable<Json>,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_preferences_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: true
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspaces": {
                  Row: {
                    "created_at": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [

                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "promote_candidate":
{ Args: { "candidate_id": string,"expected_review_state": Database["public"]['Enums']["review_state"],"request_id": string }; Returns: string
                           },
"update_lead_status":
{ Args: { "p_expected_version": number,"p_lead_id": string,"p_new_status": Database["public"]['Enums']["contact_status"],"p_request_id": string }; Returns: number
                           }
          }
          Enums: {
            "contact_channel": "email"|"phone"|"whatsapp"|"viber"|"telegram"|"instagram"|"messenger"|"other","contact_role": "owner"|"founder"|"business_development"|"partnerships"|"sales"|"marketing"|"support"|"general"|"unknown","contact_status": "contacted"|"not_contacted","crawl_job_status": "queued"|"running"|"extracting"|"validating"|"geocoding"|"review"|"accepted"|"rejected"|"failed"|"canceled","evidence_status": "confirmed"|"claimed"|"unverified","lead_type": "agency"|"brand"|"unknown","location_precision": "rooftop"|"street"|"postcode"|"city"|"admin1"|"country"|"unknown","review_state": "pending"|"accepted"|"rejected"|"needs_review","verification_state": "published"|"format_valid"|"domain_dns_valid"|"link_reachable"|"manually_confirmed"|"stale"|"invalid"|"opt_out","workspace_role": "viewer"|"editor"|"admin"|"owner"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "contact_channel": ["email", "phone", "whatsapp", "viber", "telegram", "instagram", "messenger", "other"],"contact_role": ["owner", "founder", "business_development", "partnerships", "sales", "marketing", "support", "general", "unknown"],"contact_status": ["contacted", "not_contacted"],"crawl_job_status": ["queued", "running", "extracting", "validating", "geocoding", "review", "accepted", "rejected", "failed", "canceled"],"evidence_status": ["confirmed", "claimed", "unverified"],"lead_type": ["agency", "brand", "unknown"],"location_precision": ["rooftop", "street", "postcode", "city", "admin1", "country", "unknown"],"review_state": ["pending", "accepted", "rejected", "needs_review"],"verification_state": ["published", "format_valid", "domain_dns_valid", "link_reachable", "manually_confirmed", "stale", "invalid", "opt_out"],"workspace_role": ["viewer", "editor", "admin", "owner"]
          }
        }
} as const
