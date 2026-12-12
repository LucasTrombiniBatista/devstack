-- Contas (login só com GitHub) e sessões do Spring Session JDBC.
-- Convenção do projeto: id UUID, criado_em, atualizado_em, versao e removido_em.

create table usuario (
  id uuid primary key,
  github_id bigint not null unique,
  login text not null,
  nome text,
  avatar_url text,
  bio text,
  idioma text not null default 'pt-BR',
  perfil_publico boolean not null default true,
  ultimo_login_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  versao int not null default 1,
  removido_em timestamptz
);
-- O login muda quando a pessoa renomeia a conta no GitHub; o github_id não.
create unique index usuario_login_idx on usuario (lower(login)) where removido_em is null;

-- Schema oficial do Spring Session para PostgreSQL.
create table spring_session (
  primary_id char(36) not null,
  session_id char(36) not null,
  creation_time bigint not null,
  last_access_time bigint not null,
  max_inactive_interval int not null,
  expiry_time bigint not null,
  principal_name varchar(100),
  constraint spring_session_pk primary key (primary_id)
);
create unique index spring_session_ix1 on spring_session (session_id);
create index spring_session_ix2 on spring_session (expiry_time);
create index spring_session_ix3 on spring_session (principal_name);

create table spring_session_attributes (
  session_primary_id char(36) not null,
  attribute_name varchar(200) not null,
  attribute_bytes bytea not null,
  constraint spring_session_attributes_pk primary key (session_primary_id, attribute_name),
  constraint spring_session_attributes_fk foreign key (session_primary_id)
    references spring_session (primary_id) on delete cascade
);
