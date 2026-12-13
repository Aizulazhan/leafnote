CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`notebook` text NOT NULL,
	`title` text NOT NULL,
	`content` text NOT NULL,
	`category` text NOT NULL,
	`pinned` integer NOT NULL,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `by_notebook` ON `notes` (`notebook`);