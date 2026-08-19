PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_admin_users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`role` text DEFAULT 'staff' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_admin_users`("id", "email", "password_hash", "role", "created_at", "updated_at") SELECT "id", "email", "password_hash", "role", "created_at", "updated_at" FROM `admin_users`;--> statement-breakpoint
DROP TABLE `admin_users`;--> statement-breakpoint
ALTER TABLE `__new_admin_users` RENAME TO `admin_users`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `admin_users_email_idx` ON `admin_users` (`email`);--> statement-breakpoint
CREATE TABLE `__new_cards` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`card_id` text NOT NULL,
	`activation_code_hash` text NOT NULL,
	`status` text DEFAULT 'netral' NOT NULL,
	`business_name` text,
	`google_place_id` text,
	`review_url` text,
	`managed_by_admin_id` integer,
	`activated_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`managed_by_admin_id`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
INSERT INTO `__new_cards`("id", "card_id", "activation_code_hash", "status", "business_name", "google_place_id", "review_url", "managed_by_admin_id", "activated_at", "created_at", "updated_at") SELECT "id", "card_id", "activation_code_hash", "status", "business_name", "google_place_id", "review_url", "managed_by_admin_id", "activated_at", "created_at", "updated_at" FROM `cards`;--> statement-breakpoint
DROP TABLE `cards`;--> statement-breakpoint
ALTER TABLE `__new_cards` RENAME TO `cards`;--> statement-breakpoint
CREATE UNIQUE INDEX `cards_card_id_idx` ON `cards` (`card_id`);--> statement-breakpoint
CREATE INDEX `cards_status_idx` ON `cards` (`status`);--> statement-breakpoint
CREATE INDEX `cards_business_name_idx` ON `cards` (`business_name`);--> statement-breakpoint
CREATE INDEX `cards_managed_by_admin_id_idx` ON `cards` (`managed_by_admin_id`);--> statement-breakpoint
CREATE TABLE `__new_customers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`email` text,
	`phone` text,
	`card_id` integer NOT NULL,
	`purchased_at` integer DEFAULT (unixepoch()) NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_customers`("id", "name", "email", "phone", "card_id", "purchased_at", "created_at", "updated_at") SELECT "id", "name", "email", "phone", "card_id", "purchased_at", "created_at", "updated_at" FROM `customers`;--> statement-breakpoint
DROP TABLE `customers`;--> statement-breakpoint
ALTER TABLE `__new_customers` RENAME TO `customers`;--> statement-breakpoint
CREATE UNIQUE INDEX `customers_card_id_idx` ON `customers` (`card_id`);--> statement-breakpoint
CREATE INDEX `customers_email_idx` ON `customers` (`email`);--> statement-breakpoint
CREATE TABLE `__new_scan_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`card_id` integer NOT NULL,
	`event_type` text NOT NULL,
	`user_agent` text,
	`ip_hash` text,
	`referer` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_scan_events`("id", "card_id", "event_type", "user_agent", "ip_hash", "referer", "created_at") SELECT "id", "card_id", "event_type", "user_agent", "ip_hash", "referer", "created_at" FROM `scan_events`;--> statement-breakpoint
DROP TABLE `scan_events`;--> statement-breakpoint
ALTER TABLE `__new_scan_events` RENAME TO `scan_events`;--> statement-breakpoint
CREATE INDEX `scan_events_card_created_at_idx` ON `scan_events` (`card_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `scan_events_event_type_idx` ON `scan_events` (`event_type`);--> statement-breakpoint
CREATE INDEX `scan_events_created_at_idx` ON `scan_events` (`created_at`);