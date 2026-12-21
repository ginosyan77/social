-- Date of birth, asked at sign up (people under 18 cannot register)
ALTER TABLE "users" ADD COLUMN "birthDate" DATE;
