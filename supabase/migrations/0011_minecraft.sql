-- Conexión con el servidor de Minecraft: qué jugador entró con qué ID, y la huella de la llave con la que se identifica el servidor.
create table tacoland.juego_vinculos (
  participante_id int primary key references tacoland.participantes(id),
  jugador         text not null unique,
  nombre          text not null,
  en              timestamptz not null default now()
);
create table tacoland.juego_llaves (huella text primary key, creada_en timestamptz not null default now());
alter table tacoland.juego_vinculos enable row level security;
alter table tacoland.juego_llaves enable row level security;
revoke all on tacoland.juego_vinculos, tacoland.juego_llaves from public, anon, authenticated;
