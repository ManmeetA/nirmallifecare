-- Content fixes. Run once in Supabase → SQL Editor. Safe to run again.

-- 1. Six descriptions said "Prescription only prescription medicine".
update public.products
set description = replace(description, 'Prescription only prescription medicine', 'Prescription medicine')
where description like '%Prescription only prescription medicine%';

-- 2. This category holds only diabetes medicines. The web address stays the same.
update public.categories
set name = 'Diabetic Care',
    short = 'Dc',
    description = 'Medicines for the long-term management of diabetes.'
where slug = 'cardiac-diabetic';

-- Check: expect 0 and 'Diabetic Care'.
select
  (select count(*) from public.products where description like '%Prescription only prescription medicine%') as still_wrong,
  (select name from public.categories where slug = 'cardiac-diabetic') as category_name;
