create table if not exists cars (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null,
    year integer not null,
    make text not null,
    model text not null,
    asking_price integer,
    created_at timestamptz not null default now()
);

-- Added after the first version, so existing databases need it too.
alter table cars add column if not exists trim_level text not null default '';

create index if not exists cars_user_id_created_at on cars (user_id, created_at desc);

create table if not exists scans (
    id bigint generated always as identity primary key,
    car_id uuid not null references cars (id) on delete cascade,
    image_path text not null,
    question text not null default '',
    area text not null,
    result jsonb not null,
    created_at timestamptz not null default now()
);

create index if not exists scans_car_id_area_id on scans (car_id, area, id desc);
