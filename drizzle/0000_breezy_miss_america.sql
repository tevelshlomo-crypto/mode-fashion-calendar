CREATE TABLE `fashion_bookmarks` (
	`account` text PRIMARY KEY NOT NULL,
	`items` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fashion_edits` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text,
	`updated` text NOT NULL
);
