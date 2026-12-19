
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "academy_applications": {
                  Row: {
                    "academy_group_id": string | null,"birth_date": string,"created_at": string,"current_club": string | null,"email": string | null,"guardian_name": string,"id": string,"notes": string | null,"phone": string,"player_name": string,"preferred_position": string | null,"status": Database["public"]['Enums']["request_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academy_group_id"?: string | null,"birth_date": string,"created_at"?: string,"current_club"?: string | null,"email"?: string | null,"guardian_name": string,"id"?: string,"notes"?: string | null,"phone": string,"player_name": string,"preferred_position"?: string | null,"status"?: Database["public"]['Enums']["request_status"],"updated_at"?: string
                  }
                  Update: {
                    "academy_group_id"?: string | null,"birth_date"?: string,"created_at"?: string,"current_club"?: string | null,"email"?: string | null,"guardian_name"?: string,"id"?: string,"notes"?: string | null,"phone"?: string,"player_name"?: string,"preferred_position"?: string | null,"status"?: Database["public"]['Enums']["request_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "academy_applications_academy_group_id_fkey"
      columns: ["academy_group_id"]
isOneToOne: false
      referencedRelation: "academy_groups"
      referencedColumns: ["id"]
    }
                  ]
                },"academy_groups": {
                  Row: {
                    "accepting_applications": boolean,"birth_year_from": number | null,"birth_year_to": number | null,"coach_staff_id": string | null,"created_at": string,"deleted_at": string | null,"description_ar": string | null,"description_en": string | null,"id": string,"is_demo": boolean,"name_ar": string,"name_en": string,"schedule_ar": string | null,"schedule_en": string | null,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepting_applications"?: boolean,"birth_year_from"?: number | null,"birth_year_to"?: number | null,"coach_staff_id"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"description_ar"?: string | null,"description_en"?: string | null,"id"?: string,"is_demo"?: boolean,"name_ar": string,"name_en": string,"schedule_ar"?: string | null,"schedule_en"?: string | null,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "accepting_applications"?: boolean,"birth_year_from"?: number | null,"birth_year_to"?: number | null,"coach_staff_id"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"description_ar"?: string | null,"description_en"?: string | null,"id"?: string,"is_demo"?: boolean,"name_ar"?: string,"name_en"?: string,"schedule_ar"?: string | null,"schedule_en"?: string | null,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "academy_groups_coach_staff_id_fkey"
      columns: ["coach_staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_email": string | null,"actor_id": string | null,"created_at": string,"details": NonNullable<Json>,"entity": string,"entity_id": string | null,"id": number,"summary": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_email"?: string | null,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"entity": string,"entity_id"?: string | null,"id"?: never,"summary"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_email"?: string | null,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"entity"?: string,"entity_id"?: string | null,"id"?: never,"summary"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"comments": {
                  Row: {
                    "author_name": string,"body": string,"client_hash": string | null,"created_at": string,"id": string,"moderated_at": string | null,"moderated_by": string | null,"news_id": string,"status": Database["public"]['Enums']["comment_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "author_name": string,"body": string,"client_hash"?: string | null,"created_at"?: string,"id"?: string,"moderated_at"?: string | null,"moderated_by"?: string | null,"news_id": string,"status"?: Database["public"]['Enums']["comment_status"]
                  }
                  Update: {
                    "author_name"?: string,"body"?: string,"client_hash"?: string | null,"created_at"?: string,"id"?: string,"moderated_at"?: string | null,"moderated_by"?: string | null,"news_id"?: string,"status"?: Database["public"]['Enums']["comment_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_news_id_fkey"
      columns: ["news_id"]
isOneToOne: false
      referencedRelation: "news"
      referencedColumns: ["id"]
    }
                  ]
                },"competitions": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"description_ar": string | null,"description_en": string | null,"id": string,"is_demo": boolean,"logo_url": string | null,"name_ar": string,"name_en": string,"points_draw": number,"points_loss": number,"points_win": number,"rounds_count": number | null,"season_id": string,"show_standings": boolean,"slug": string,"tiebreakers": (string)[],"type": Database["public"]['Enums']["competition_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"description_ar"?: string | null,"description_en"?: string | null,"id"?: string,"is_demo"?: boolean,"logo_url"?: string | null,"name_ar": string,"name_en": string,"points_draw"?: number,"points_loss"?: number,"points_win"?: number,"rounds_count"?: number | null,"season_id": string,"show_standings"?: boolean,"slug": string,"tiebreakers"?: (string)[],"type"?: Database["public"]['Enums']["competition_type"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"description_ar"?: string | null,"description_en"?: string | null,"id"?: string,"is_demo"?: boolean,"logo_url"?: string | null,"name_ar"?: string,"name_en"?: string,"points_draw"?: number,"points_loss"?: number,"points_win"?: number,"rounds_count"?: number | null,"season_id"?: string,"show_standings"?: boolean,"slug"?: string,"tiebreakers"?: (string)[],"type"?: Database["public"]['Enums']["competition_type"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "competitions_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "seasons"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_messages": {
                  Row: {
                    "created_at": string,"email": string,"id": string,"message": string,"name": string,"phone": string | null,"status": Database["public"]['Enums']["request_status"],"subject": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string,"message": string,"name": string,"phone"?: string | null,"status"?: Database["public"]['Enums']["request_status"],"subject": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string,"message"?: string,"name"?: string,"phone"?: string | null,"status"?: Database["public"]['Enums']["request_status"],"subject"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"history_milestones": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"description_ar": string | null,"description_en": string | null,"id": string,"image_url": string | null,"is_demo": boolean,"sort_order": number,"title_ar": string,"title_en": string | null,"updated_at": string,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"description_ar"?: string | null,"description_en"?: string | null,"id"?: string,"image_url"?: string | null,"is_demo"?: boolean,"sort_order"?: number,"title_ar": string,"title_en"?: string | null,"updated_at"?: string,"year": number
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"description_ar"?: string | null,"description_en"?: string | null,"id"?: string,"image_url"?: string | null,"is_demo"?: boolean,"sort_order"?: number,"title_ar"?: string,"title_en"?: string | null,"updated_at"?: string,"year"?: number
                  }
                  Relationships: [
                    
                  ]
                },"legends": {
                  Row: {
                    "bio_ar": string | null,"bio_en": string | null,"created_at": string,"deleted_at": string | null,"era": string | null,"id": string,"is_demo": boolean,"name_ar": string,"name_en": string | null,"photo_url": string | null,"role_ar": string | null,"role_en": string | null,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bio_ar"?: string | null,"bio_en"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"era"?: string | null,"id"?: string,"is_demo"?: boolean,"name_ar": string,"name_en"?: string | null,"photo_url"?: string | null,"role_ar"?: string | null,"role_en"?: string | null,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "bio_ar"?: string | null,"bio_en"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"era"?: string | null,"id"?: string,"is_demo"?: boolean,"name_ar"?: string,"name_en"?: string | null,"photo_url"?: string | null,"role_ar"?: string | null,"role_en"?: string | null,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"match_events": {
                  Row: {
                    "created_at": string,"detail_ar": string | null,"detail_en": string | null,"extra_minute": number | null,"id": string,"match_id": string,"minute": number,"player_id": string | null,"player_name": string | null,"related_player_id": string | null,"related_player_name": string | null,"team_id": string | null,"type": Database["public"]['Enums']["match_event_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"detail_ar"?: string | null,"detail_en"?: string | null,"extra_minute"?: number | null,"id"?: string,"match_id": string,"minute": number,"player_id"?: string | null,"player_name"?: string | null,"related_player_id"?: string | null,"related_player_name"?: string | null,"team_id"?: string | null,"type": Database["public"]['Enums']["match_event_type"]
                  }
                  Update: {
                    "created_at"?: string,"detail_ar"?: string | null,"detail_en"?: string | null,"extra_minute"?: number | null,"id"?: string,"match_id"?: string,"minute"?: number,"player_id"?: string | null,"player_name"?: string | null,"related_player_id"?: string | null,"related_player_name"?: string | null,"team_id"?: string | null,"type"?: Database["public"]['Enums']["match_event_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_events_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_events_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_events_related_player_id_fkey"
      columns: ["related_player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_events_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"match_lineups": {
                  Row: {
                    "created_at": string,"id": string,"is_captain": boolean,"is_starter": boolean,"match_id": string,"minutes_played": number | null,"player_id": string | null,"player_name": string | null,"position_code": string | null,"rating": number | null,"shirt_number": number | null,"slot": number | null,"team_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_captain"?: boolean,"is_starter"?: boolean,"match_id": string,"minutes_played"?: number | null,"player_id"?: string | null,"player_name"?: string | null,"position_code"?: string | null,"rating"?: number | null,"shirt_number"?: number | null,"slot"?: number | null,"team_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_captain"?: boolean,"is_starter"?: boolean,"match_id"?: string,"minutes_played"?: number | null,"player_id"?: string | null,"player_name"?: string | null,"position_code"?: string | null,"rating"?: number | null,"shirt_number"?: number | null,"slot"?: number | null,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_lineups_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_lineups_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_lineups_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"match_statistics": {
                  Row: {
                    "corners": number | null,"fouls": number | null,"match_id": string,"offsides": number | null,"pass_accuracy": number | null,"passes": number | null,"possession": number | null,"red_cards": number | null,"shots": number | null,"shots_on_target": number | null,"team_id": string,"updated_at": string,"yellow_cards": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "corners"?: number | null,"fouls"?: number | null,"match_id": string,"offsides"?: number | null,"pass_accuracy"?: number | null,"passes"?: number | null,"possession"?: number | null,"red_cards"?: number | null,"shots"?: number | null,"shots_on_target"?: number | null,"team_id": string,"updated_at"?: string,"yellow_cards"?: number | null
                  }
                  Update: {
                    "corners"?: number | null,"fouls"?: number | null,"match_id"?: string,"offsides"?: number | null,"pass_accuracy"?: number | null,"passes"?: number | null,"possession"?: number | null,"red_cards"?: number | null,"shots"?: number | null,"shots_on_target"?: number | null,"team_id"?: string,"updated_at"?: string,"yellow_cards"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_statistics_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_statistics_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"matches": {
                  Row: {
                    "attendance": number | null,"away_coach": string | null,"away_formation": string | null,"away_penalties": number | null,"away_score": number | null,"away_team_id": string,"competition_id": string,"created_at": string,"deleted_at": string | null,"highlights_url": string | null,"home_coach": string | null,"home_formation": string | null,"home_penalties": number | null,"home_score": number | null,"home_team_id": string,"id": string,"is_demo": boolean,"kickoff_at": string,"live_minute": number | null,"referee": string | null,"report_ar": string | null,"report_en": string | null,"round": string | null,"slug": string,"status": Database["public"]['Enums']["match_status"],"stream_url": string | null,"updated_at": string,"venue": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attendance"?: number | null,"away_coach"?: string | null,"away_formation"?: string | null,"away_penalties"?: number | null,"away_score"?: number | null,"away_team_id": string,"competition_id": string,"created_at"?: string,"deleted_at"?: string | null,"highlights_url"?: string | null,"home_coach"?: string | null,"home_formation"?: string | null,"home_penalties"?: number | null,"home_score"?: number | null,"home_team_id": string,"id"?: string,"is_demo"?: boolean,"kickoff_at": string,"live_minute"?: number | null,"referee"?: string | null,"report_ar"?: string | null,"report_en"?: string | null,"round"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["match_status"],"stream_url"?: string | null,"updated_at"?: string,"venue"?: string | null
                  }
                  Update: {
                    "attendance"?: number | null,"away_coach"?: string | null,"away_formation"?: string | null,"away_penalties"?: number | null,"away_score"?: number | null,"away_team_id"?: string,"competition_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"highlights_url"?: string | null,"home_coach"?: string | null,"home_formation"?: string | null,"home_penalties"?: number | null,"home_score"?: number | null,"home_team_id"?: string,"id"?: string,"is_demo"?: boolean,"kickoff_at"?: string,"live_minute"?: number | null,"referee"?: string | null,"report_ar"?: string | null,"report_en"?: string | null,"round"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["match_status"],"stream_url"?: string | null,"updated_at"?: string,"venue"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_away_team_id_fkey"
      columns: ["away_team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_competition_id_fkey"
      columns: ["competition_id"]
isOneToOne: false
      referencedRelation: "competitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_home_team_id_fkey"
      columns: ["home_team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"media": {
                  Row: {
                    "category": Database["public"]['Enums']["media_category"],"created_at": string,"deleted_at": string | null,"description_ar": string | null,"description_en": string | null,"id": string,"is_demo": boolean,"is_featured": boolean,"match_id": string | null,"player_id": string | null,"provider": Database["public"]['Enums']["media_provider"],"season_id": string | null,"storage_path": string | null,"taken_at": string | null,"thumbnail_url": string | null,"title_ar": string,"title_en": string | null,"type": Database["public"]['Enums']["media_type"],"updated_at": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": Database["public"]['Enums']["media_category"],"created_at"?: string,"deleted_at"?: string | null,"description_ar"?: string | null,"description_en"?: string | null,"id"?: string,"is_demo"?: boolean,"is_featured"?: boolean,"match_id"?: string | null,"player_id"?: string | null,"provider"?: Database["public"]['Enums']["media_provider"],"season_id"?: string | null,"storage_path"?: string | null,"taken_at"?: string | null,"thumbnail_url"?: string | null,"title_ar": string,"title_en"?: string | null,"type": Database["public"]['Enums']["media_type"],"updated_at"?: string,"url": string
                  }
                  Update: {
                    "category"?: Database["public"]['Enums']["media_category"],"created_at"?: string,"deleted_at"?: string | null,"description_ar"?: string | null,"description_en"?: string | null,"id"?: string,"is_demo"?: boolean,"is_featured"?: boolean,"match_id"?: string | null,"player_id"?: string | null,"provider"?: Database["public"]['Enums']["media_provider"],"season_id"?: string | null,"storage_path"?: string | null,"taken_at"?: string | null,"thumbnail_url"?: string | null,"title_ar"?: string,"title_en"?: string | null,"type"?: Database["public"]['Enums']["media_type"],"updated_at"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "media_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "media_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "media_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "seasons"
      referencedColumns: ["id"]
    }
                  ]
                },"news": {
                  Row: {
                    "allow_comments": boolean,"author_id": string | null,"author_name": string | null,"category_id": string | null,"content_ar": string | null,"content_en": string | null,"cover_alt": string | null,"cover_url": string | null,"created_at": string,"deleted_at": string | null,"excerpt_ar": string | null,"excerpt_en": string | null,"id": string,"is_breaking": boolean,"is_demo": boolean,"is_featured": boolean,"match_id": string | null,"published_at": string | null,"search_vector": unknown,"seo_description": string | null,"seo_title": string | null,"slug": string,"status": Database["public"]['Enums']["news_status"],"title_ar": string,"title_en": string | null,"updated_at": string,"video_url": string | null,"views": number
                  }
                  ComputedFields: never
                  Insert: {
                    "allow_comments"?: boolean,"author_id"?: string | null,"author_name"?: string | null,"category_id"?: string | null,"content_ar"?: string | null,"content_en"?: string | null,"cover_alt"?: string | null,"cover_url"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"excerpt_ar"?: string | null,"excerpt_en"?: string | null,"id"?: string,"is_breaking"?: boolean,"is_demo"?: boolean,"is_featured"?: boolean,"match_id"?: string | null,"published_at"?: string | null,"search_vector"?: never,"seo_description"?: string | null,"seo_title"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["news_status"],"title_ar": string,"title_en"?: string | null,"updated_at"?: string,"video_url"?: string | null,"views"?: number
                  }
                  Update: {
                    "allow_comments"?: boolean,"author_id"?: string | null,"author_name"?: string | null,"category_id"?: string | null,"content_ar"?: string | null,"content_en"?: string | null,"cover_alt"?: string | null,"cover_url"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"excerpt_ar"?: string | null,"excerpt_en"?: string | null,"id"?: string,"is_breaking"?: boolean,"is_demo"?: boolean,"is_featured"?: boolean,"match_id"?: string | null,"published_at"?: string | null,"search_vector"?: never,"seo_description"?: string | null,"seo_title"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["news_status"],"title_ar"?: string,"title_en"?: string | null,"updated_at"?: string,"video_url"?: string | null,"views"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "news_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "news_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "news_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    }
                  ]
                },"news_categories": {
                  Row: {
                    "color": string | null,"created_at": string,"id": string,"is_demo": boolean,"name_ar": string,"name_en": string,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string | null,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"name_ar": string,"name_en": string,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "color"?: string | null,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"name_ar"?: string,"name_en"?: string,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"news_tag_map": {
                  Row: {
                    "news_id": string,"tag_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "news_id": string,"tag_id": string
                  }
                  Update: {
                    "news_id"?: string,"tag_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "news_tag_map_news_id_fkey"
      columns: ["news_id"]
isOneToOne: false
      referencedRelation: "news"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "news_tag_map_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "news_tags"
      referencedColumns: ["id"]
    }
                  ]
                },"news_tags": {
                  Row: {
                    "created_at": string,"id": string,"is_demo": boolean,"name_ar": string,"name_en": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_demo"?: boolean,"name_ar": string,"name_en": string,"slug": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_demo"?: boolean,"name_ar"?: string,"name_en"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notifications": {
                  Row: {
                    "body_ar": string | null,"body_en": string | null,"created_at": string,"id": string,"is_demo": boolean,"link": string | null,"match_id": string | null,"news_id": string | null,"published_at": string,"title_ar": string,"title_en": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body_ar"?: string | null,"body_en"?: string | null,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"link"?: string | null,"match_id"?: string | null,"news_id"?: string | null,"published_at"?: string,"title_ar": string,"title_en"?: string | null,"type": string
                  }
                  Update: {
                    "body_ar"?: string | null,"body_en"?: string | null,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"link"?: string | null,"match_id"?: string | null,"news_id"?: string | null,"published_at"?: string,"title_ar"?: string,"title_en"?: string | null,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_news_id_fkey"
      columns: ["news_id"]
isOneToOne: false
      referencedRelation: "news"
      referencedColumns: ["id"]
    }
                  ]
                },"page_views": {
                  Row: {
                    "day": string,"path": string,"views": number
                  }
                  ComputedFields: never
                  Insert: {
                    "day"?: string,"path": string,"views"?: number
                  }
                  Update: {
                    "day"?: string,"path"?: string,"views"?: number
                  }
                  Relationships: [
                    
                  ]
                },"pages": {
                  Row: {
                    "content_ar": string | null,"content_en": string | null,"created_at": string,"deleted_at": string | null,"id": string,"is_published": boolean,"show_in_footer": boolean,"slug": string,"sort_order": number,"title_ar": string,"title_en": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content_ar"?: string | null,"content_en"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_published"?: boolean,"show_in_footer"?: boolean,"slug": string,"sort_order"?: number,"title_ar": string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "content_ar"?: string | null,"content_en"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_published"?: boolean,"show_in_footer"?: boolean,"slug"?: string,"sort_order"?: number,"title_ar"?: string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"permissions": {
                  Row: {
                    "created_at": string,"description": string,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description": string,"key": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"player_tests": {
                  Row: {
                    "created_at": string,"id": string,"notes": string | null,"player_id": string,"test_date": string,"test_type": string,"unit": string | null,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"notes"?: string | null,"player_id": string,"test_date": string,"test_type": string,"unit"?: string | null,"value": number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"notes"?: string | null,"player_id"?: string,"test_date"?: string,"test_type"?: string,"unit"?: string | null,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_tests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"players": {
                  Row: {
                    "bio_ar": string | null,"bio_en": string | null,"birth_date": string | null,"created_at": string,"deleted_at": string | null,"detailed_position": string | null,"full_name_ar": string,"full_name_en": string,"height_cm": number | null,"id": string,"is_demo": boolean,"is_featured": boolean,"joined_at": string | null,"nationality": string | null,"photo_url": string | null,"position": Database["public"]['Enums']["player_position"],"preferred_foot": string | null,"shirt_number": number | null,"short_name_ar": string | null,"short_name_en": string | null,"slug": string,"sort_order": number,"status": Database["public"]['Enums']["player_status"],"team_id": string | null,"updated_at": string,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bio_ar"?: string | null,"bio_en"?: string | null,"birth_date"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"detailed_position"?: string | null,"full_name_ar": string,"full_name_en": string,"height_cm"?: number | null,"id"?: string,"is_demo"?: boolean,"is_featured"?: boolean,"joined_at"?: string | null,"nationality"?: string | null,"photo_url"?: string | null,"position": Database["public"]['Enums']["player_position"],"preferred_foot"?: string | null,"shirt_number"?: number | null,"short_name_ar"?: string | null,"short_name_en"?: string | null,"slug": string,"sort_order"?: number,"status"?: Database["public"]['Enums']["player_status"],"team_id"?: string | null,"updated_at"?: string,"weight_kg"?: number | null
                  }
                  Update: {
                    "bio_ar"?: string | null,"bio_en"?: string | null,"birth_date"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"detailed_position"?: string | null,"full_name_ar"?: string,"full_name_en"?: string,"height_cm"?: number | null,"id"?: string,"is_demo"?: boolean,"is_featured"?: boolean,"joined_at"?: string | null,"nationality"?: string | null,"photo_url"?: string | null,"position"?: Database["public"]['Enums']["player_position"],"preferred_foot"?: string | null,"shirt_number"?: number | null,"short_name_ar"?: string | null,"short_name_en"?: string | null,"slug"?: string,"sort_order"?: number,"status"?: Database["public"]['Enums']["player_status"],"team_id"?: string | null,"updated_at"?: string,"weight_kg"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "players_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"poll_options": {
                  Row: {
                    "id": string,"label_ar": string | null,"label_en": string | null,"player_id": string | null,"poll_id": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"label_ar"?: string | null,"label_en"?: string | null,"player_id"?: string | null,"poll_id": string,"sort_order"?: number
                  }
                  Update: {
                    "id"?: string,"label_ar"?: string | null,"label_en"?: string | null,"player_id"?: string | null,"poll_id"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "poll_options_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "poll_options_poll_id_fkey"
      columns: ["poll_id"]
isOneToOne: false
      referencedRelation: "polls"
      referencedColumns: ["id"]
    }
                  ]
                },"poll_votes": {
                  Row: {
                    "created_at": string,"id": string,"option_id": string,"poll_id": string,"voter_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"option_id": string,"poll_id": string,"voter_hash": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"option_id"?: string,"poll_id"?: string,"voter_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "poll_votes_option_id_fkey"
      columns: ["option_id"]
isOneToOne: false
      referencedRelation: "poll_options"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "poll_votes_poll_id_fkey"
      columns: ["poll_id"]
isOneToOne: false
      referencedRelation: "polls"
      referencedColumns: ["id"]
    }
                  ]
                },"polls": {
                  Row: {
                    "closes_at": string | null,"created_at": string,"deleted_at": string | null,"id": string,"is_active": boolean,"is_demo": boolean,"match_id": string | null,"opens_at": string,"question_ar": string,"question_en": string | null,"show_results": boolean,"type": Database["public"]['Enums']["poll_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "closes_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"is_demo"?: boolean,"match_id"?: string | null,"opens_at"?: string,"question_ar": string,"question_en"?: string | null,"show_results"?: boolean,"type"?: Database["public"]['Enums']["poll_type"],"updated_at"?: string
                  }
                  Update: {
                    "closes_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"is_demo"?: boolean,"match_id"?: string | null,"opens_at"?: string,"question_ar"?: string,"question_en"?: string | null,"show_results"?: boolean,"type"?: Database["public"]['Enums']["poll_type"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "polls_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"email": string,"full_name": string | null,"id": string,"is_active": boolean,"last_sign_in_at": string | null,"role_key": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"email": string,"full_name"?: string | null,"id": string,"is_active"?: boolean,"last_sign_in_at"?: string | null,"role_key"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"email"?: string,"full_name"?: string | null,"id"?: string,"is_active"?: boolean,"last_sign_in_at"?: string | null,"role_key"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_role_key_fkey"
      columns: ["role_key"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["key"]
    }
                  ]
                },"rate_limits": {
                  Row: {
                    "hits": number,"key": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hits"?: number,"key": string,"window_start"?: string
                  }
                  Update: {
                    "hits"?: number,"key"?: string,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"role_permissions": {
                  Row: {
                    "permission_key": string,"role_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "permission_key": string,"role_key": string
                  }
                  Update: {
                    "permission_key"?: string,"role_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "role_permissions_permission_key_fkey"
      columns: ["permission_key"]
isOneToOne: false
      referencedRelation: "permissions"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "role_permissions_role_key_fkey"
      columns: ["role_key"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["key"]
    }
                  ]
                },"roles": {
                  Row: {
                    "created_at": string,"description": string | null,"key": string,"name_ar": string,"name_en": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"key": string,"name_ar": string,"name_en": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"key"?: string,"name_ar"?: string,"name_en"?: string
                  }
                  Relationships: [
                    
                  ]
                },"seasons": {
                  Row: {
                    "created_at": string,"end_date": string,"id": string,"is_current": boolean,"is_demo": boolean,"name": string,"start_date": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_date": string,"id"?: string,"is_current"?: boolean,"is_demo"?: boolean,"name": string,"start_date": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"end_date"?: string,"id"?: string,"is_current"?: boolean,"is_demo"?: boolean,"name"?: string,"start_date"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"site_settings": {
                  Row: {
                    "key": string,"updated_at": string,"updated_by": string | null,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"updated_at"?: string,"updated_by"?: string | null,"value"?: NonNullable<Json>
                  }
                  Update: {
                    "key"?: string,"updated_at"?: string,"updated_by"?: string | null,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"sponsors": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"id": string,"is_active": boolean,"is_demo": boolean,"logo_url": string | null,"name": string,"sort_order": number,"tier": string,"updated_at": string,"website_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"is_demo"?: boolean,"logo_url"?: string | null,"name": string,"sort_order"?: number,"tier"?: string,"updated_at"?: string,"website_url"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"is_demo"?: boolean,"logo_url"?: string | null,"name"?: string,"sort_order"?: number,"tier"?: string,"updated_at"?: string,"website_url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"staff": {
                  Row: {
                    "bio_ar": string | null,"bio_en": string | null,"birth_date": string | null,"created_at": string,"deleted_at": string | null,"full_name_ar": string,"full_name_en": string,"id": string,"is_demo": boolean,"joined_at": string | null,"nationality": string | null,"photo_url": string | null,"role": Database["public"]['Enums']["staff_role"],"slug": string,"sort_order": number,"title_ar": string | null,"title_en": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bio_ar"?: string | null,"bio_en"?: string | null,"birth_date"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"full_name_ar": string,"full_name_en": string,"id"?: string,"is_demo"?: boolean,"joined_at"?: string | null,"nationality"?: string | null,"photo_url"?: string | null,"role": Database["public"]['Enums']["staff_role"],"slug": string,"sort_order"?: number,"title_ar"?: string | null,"title_en"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "bio_ar"?: string | null,"bio_en"?: string | null,"birth_date"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"full_name_ar"?: string,"full_name_en"?: string,"id"?: string,"is_demo"?: boolean,"joined_at"?: string | null,"nationality"?: string | null,"photo_url"?: string | null,"role"?: Database["public"]['Enums']["staff_role"],"slug"?: string,"sort_order"?: number,"title_ar"?: string | null,"title_en"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"standings": {
                  Row: {
                    "adjustment_note": string | null,"competition_id": string,"created_at": string,"group_name": string | null,"points_adjustment": number,"team_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "adjustment_note"?: string | null,"competition_id": string,"created_at"?: string,"group_name"?: string | null,"points_adjustment"?: number,"team_id": string
                  }
                  Update: {
                    "adjustment_note"?: string | null,"competition_id"?: string,"created_at"?: string,"group_name"?: string | null,"points_adjustment"?: number,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "standings_competition_id_fkey"
      columns: ["competition_id"]
isOneToOne: false
      referencedRelation: "competitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "standings_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"subscribers": {
                  Row: {
                    "created_at": string,"email": string,"id": string,"locale": string,"topics": (string)[],"unsubscribe_token": string,"unsubscribed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string,"locale"?: string,"topics"?: (string)[],"unsubscribe_token"?: string,"unsubscribed_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string,"locale"?: string,"topics"?: (string)[],"unsubscribe_token"?: string,"unsubscribed_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"teams": {
                  Row: {
                    "city": string | null,"created_at": string,"deleted_at": string | null,"founded_year": number | null,"id": string,"is_demo": boolean,"is_own_club": boolean,"logo_url": string | null,"name_ar": string,"name_en": string,"short_name": string | null,"stadium": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"founded_year"?: number | null,"id"?: string,"is_demo"?: boolean,"is_own_club"?: boolean,"logo_url"?: string | null,"name_ar": string,"name_en": string,"short_name"?: string | null,"stadium"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "city"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"founded_year"?: number | null,"id"?: string,"is_demo"?: boolean,"is_own_club"?: boolean,"logo_url"?: string | null,"name_ar"?: string,"name_en"?: string,"short_name"?: string | null,"stadium"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"training_programs": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"description_ar": string | null,"description_en": string | null,"ends_on": string | null,"id": string,"is_demo": boolean,"phase": string,"sort_order": number,"starts_on": string | null,"title_ar": string,"title_en": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"description_ar"?: string | null,"description_en"?: string | null,"ends_on"?: string | null,"id"?: string,"is_demo"?: boolean,"phase": string,"sort_order"?: number,"starts_on"?: string | null,"title_ar": string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"description_ar"?: string | null,"description_en"?: string | null,"ends_on"?: string | null,"id"?: string,"is_demo"?: boolean,"phase"?: string,"sort_order"?: number,"starts_on"?: string | null,"title_ar"?: string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"training_sessions": {
                  Row: {
                    "academy_group_id": string | null,"created_at": string,"deleted_at": string | null,"ends_at": string,"id": string,"is_demo": boolean,"is_public": boolean,"location": string | null,"notes_ar": string | null,"notes_en": string | null,"program_id": string | null,"session_type": string,"starts_at": string,"title_ar": string,"title_en": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academy_group_id"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"ends_at": string,"id"?: string,"is_demo"?: boolean,"is_public"?: boolean,"location"?: string | null,"notes_ar"?: string | null,"notes_en"?: string | null,"program_id"?: string | null,"session_type": string,"starts_at": string,"title_ar": string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "academy_group_id"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"ends_at"?: string,"id"?: string,"is_demo"?: boolean,"is_public"?: boolean,"location"?: string | null,"notes_ar"?: string | null,"notes_en"?: string | null,"program_id"?: string | null,"session_type"?: string,"starts_at"?: string,"title_ar"?: string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "training_sessions_academy_group_id_fkey"
      columns: ["academy_group_id"]
isOneToOne: false
      referencedRelation: "academy_groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "training_sessions_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "training_programs"
      referencedColumns: ["id"]
    }
                  ]
                },"trophies": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"description_ar": string | null,"description_en": string | null,"id": string,"image_url": string | null,"is_demo": boolean,"seasons": (string)[],"sort_order": number,"title_ar": string,"title_en": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"description_ar"?: string | null,"description_en"?: string | null,"id"?: string,"image_url"?: string | null,"is_demo"?: boolean,"seasons"?: (string)[],"sort_order"?: number,"title_ar": string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"description_ar"?: string | null,"description_en"?: string | null,"id"?: string,"image_url"?: string | null,"is_demo"?: boolean,"seasons"?: (string)[],"sort_order"?: number,"title_ar"?: string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "player_statistics": {
                  Row: {
                    "appearances": number,"assists": number,"avg_rating": number | null,"competition_id": string | null,"goals": number,"minutes": number,"penalty_goals": number,"player_id": string | null,"red_cards": number,"season_id": string,"starts": number,"yellow_cards": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "competitions_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "seasons"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "audit_entities":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"can_upload_media":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"cast_vote":
{ Args: { "p_option_id": string,"p_poll_id": string,"p_voter_hash": string }; Returns: string
                           },
"check_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"demo_data_present":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"has_any_permission":
{ Args: { "p_permissions": (string)[] }; Returns: boolean
                           },
"has_permission":
{ Args: { "p_permission": string }; Returns: boolean
                           },
"increment_news_views":
{ Args: { "p_news_id": string }; Returns: undefined
                           },
"match_score_from_events":
{ Args: { "p_match_id": string }; Returns: {
              "away": number,"home": number
            }[]
                           },
"my_permissions":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"poll_results":
{ Args: { "p_poll_id": string }; Returns: {
              "option_id": string,"votes": number
            }[]
                           },
"purge_demo_data":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"replace_match_lineup":
{ Args: { "p_match_id": string,"p_rows": Json,"p_team_id": string }; Returns: number
                           },
"set_current_season":
{ Args: { "p_season_id": string }; Returns: undefined
                           },
"set_news_tags":
{ Args: { "p_news_id": string,"p_tag_ids": (string)[] }; Returns: undefined
                           },
"track_page_view":
{ Args: { "p_path": string }; Returns: undefined
                           }
          }
          Enums: {
            "comment_status": "pending"|"approved"|"rejected"|"spam","competition_type": "league"|"cup"|"super_cup"|"friendly"|"continental","match_event_type": "kickoff"|"goal"|"own_goal"|"penalty_goal"|"penalty_missed"|"yellow_card"|"second_yellow"|"red_card"|"substitution"|"half_time"|"second_half"|"full_time"|"var"|"injury"|"note","match_status": "scheduled"|"live"|"half_time"|"full_time"|"postponed"|"cancelled","media_category": "match_photos"|"training_photos"|"player_photos"|"competition_photos"|"videos"|"goals"|"highlights"|"interviews"|"press_conferences"|"history","media_provider": "upload"|"youtube"|"external","media_type": "image"|"video","news_status": "draft"|"published"|"archived","player_position": "GK"|"DF"|"MF"|"FW","player_status": "active"|"injured"|"suspended"|"unregistered","poll_type": "general"|"man_of_the_match"|"player_of_the_month"|"goal_of_the_month","request_status": "new"|"in_review"|"accepted"|"rejected"|"closed","staff_role": "head_coach"|"assistant_coach"|"goalkeeper_coach"|"fitness_coach"|"team_manager"|"medical"|"media_officer"|"analyst"|"board"|"other"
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
            "comment_status": ["pending", "approved", "rejected", "spam"],"competition_type": ["league", "cup", "super_cup", "friendly", "continental"],"match_event_type": ["kickoff", "goal", "own_goal", "penalty_goal", "penalty_missed", "yellow_card", "second_yellow", "red_card", "substitution", "half_time", "second_half", "full_time", "var", "injury", "note"],"match_status": ["scheduled", "live", "half_time", "full_time", "postponed", "cancelled"],"media_category": ["match_photos", "training_photos", "player_photos", "competition_photos", "videos", "goals", "highlights", "interviews", "press_conferences", "history"],"media_provider": ["upload", "youtube", "external"],"media_type": ["image", "video"],"news_status": ["draft", "published", "archived"],"player_position": ["GK", "DF", "MF", "FW"],"player_status": ["active", "injured", "suspended", "unregistered"],"poll_type": ["general", "man_of_the_match", "player_of_the_month", "goal_of_the_month"],"request_status": ["new", "in_review", "accepted", "rejected", "closed"],"staff_role": ["head_coach", "assistant_coach", "goalkeeper_coach", "fitness_coach", "team_manager", "medical", "media_officer", "analyst", "board", "other"]
          }
        }
} as const
