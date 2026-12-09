-- AlterTable
ALTER TABLE "comments" ADD COLUMN     "createdAt" INTEGER DEFAULT (EXTRACT(epoch FROM now()))::integer;

-- AlterTable
ALTER TABLE "follows" ADD COLUMN     "createdAt" INTEGER DEFAULT (EXTRACT(epoch FROM now()))::integer;

-- AlterTable
ALTER TABLE "likes" ADD COLUMN     "createdAt" INTEGER DEFAULT (EXTRACT(epoch FROM now()))::integer;

-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "createdAt" INTEGER DEFAULT (EXTRACT(epoch FROM now()))::integer;
