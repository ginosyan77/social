-- Adds creation timestamps (unix seconds) to posts, comments, likes and follows.
-- Existing rows are backfilled in id order so older rows get older timestamps
-- instead of all sharing the moment the migration ran.

-- AlterTable
ALTER TABLE "comments" ADD COLUMN     "createdAt" INTEGER DEFAULT (EXTRACT(epoch FROM now()))::integer;

-- AlterTable
ALTER TABLE "follows" ADD COLUMN     "createdAt" INTEGER DEFAULT (EXTRACT(epoch FROM now()))::integer;

-- AlterTable
ALTER TABLE "likes" ADD COLUMN     "createdAt" INTEGER DEFAULT (EXTRACT(epoch FROM now()))::integer;

-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "createdAt" INTEGER DEFAULT (EXTRACT(epoch FROM now()))::integer;

-- Backfill: posts 6 hours apart, newest ending now
UPDATE "posts"
SET "createdAt" = (EXTRACT(epoch FROM now()))::integer - ((SELECT COALESCE(MAX("id"), 0) FROM "posts") - "id") * 21600;

-- Backfill: follows one day apart
UPDATE "follows"
SET "createdAt" = (EXTRACT(epoch FROM now()))::integer - ((SELECT COALESCE(MAX("id"), 0) FROM "follows") - "id") * 86400;

-- Backfill: likes and comments spread in id order, never earlier than their post
UPDATE "likes" AS l
SET "createdAt" = GREATEST(
    (EXTRACT(epoch FROM now()))::integer - ((SELECT COALESCE(MAX("id"), 0) FROM "likes") - l."id") * 1800,
    COALESCE((SELECT p."createdAt" + 300 FROM "posts" AS p WHERE p."id" = l."postId"), 0)
);

UPDATE "comments" AS c
SET "createdAt" = GREATEST(
    (EXTRACT(epoch FROM now()))::integer - ((SELECT COALESCE(MAX("id"), 0) FROM "comments") - c."id") * 1800,
    COALESCE((SELECT p."createdAt" + 600 FROM "posts" AS p WHERE p."id" = c."postId"), 0)
);
