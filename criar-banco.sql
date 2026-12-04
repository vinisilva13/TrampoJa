CREATE TABLE interesses (
      perfil TEXT NOT NULL CHECK (perfil IN ('empresa', 'freelancer')),
      email TEXT NOT NULL,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (perfil, email)
    ) STRICT
  ;

CREATE TABLE contas (
      id INTEGER PRIMARY KEY,
      nome TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      perfil TEXT NOT NULL CHECK (perfil IN ('empresa', 'freelancer')),
      empresa TEXT,
      senha_salt BLOB NOT NULL,
      senha_chave BLOB NOT NULL,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CHECK ((perfil = 'empresa' AND empresa IS NOT NULL) OR (perfil = 'freelancer' AND empresa IS NULL))
    ) STRICT;

CREATE TABLE sessoes (
      token_hash TEXT PRIMARY KEY,
      conta_id INTEGER NOT NULL REFERENCES contas(id) ON DELETE CASCADE,
      expira_em INTEGER NOT NULL
    ) STRICT;

CREATE INDEX sessoes_expiracao ON sessoes (expira_em);

CREATE TABLE vagas (
      id INTEGER PRIMARY KEY,
      empresa_id INTEGER NOT NULL REFERENCES contas(id),
      titulo TEXT NOT NULL,
      categoria TEXT NOT NULL CHECK (categoria IN ('eventos', 'restaurantes', 'limpeza')),
      bairro TEXT NOT NULL,
      endereco TEXT NOT NULL,
      descricao TEXT NOT NULL,
      data TEXT NOT NULL,
      inicio TEXT NOT NULL,
      fim TEXT NOT NULL,
      termina_em TEXT NOT NULL,
      valor INTEGER NOT NULL CHECK (valor > 0),
      vagas INTEGER NOT NULL CHECK (vagas BETWEEN 1 AND 50),
      experiencia INTEGER NOT NULL CHECK (experiencia IN (0, 1)),
      imagem TEXT
    ) STRICT;

CREATE TABLE candidaturas (
      id INTEGER PRIMARY KEY,
      vaga_id INTEGER NOT NULL REFERENCES vagas(id),
      freelancer_id INTEGER NOT NULL REFERENCES contas(id),
      valor INTEGER NOT NULL CHECK (valor > 0),
      situacao TEXT NOT NULL CHECK (situacao IN ('pendente', 'selecionada', 'contratada', 'concluida', 'recusada', 'retirada')),
      confirmou_empresa INTEGER NOT NULL DEFAULT 0 CHECK (confirmou_empresa IN (0, 1)),
      confirmou_freelancer INTEGER NOT NULL DEFAULT 0 CHECK (confirmou_freelancer IN (0, 1)),
      UNIQUE (vaga_id, freelancer_id)
    ) STRICT;

CREATE TABLE creditos_de_teste (
      empresa_id INTEGER PRIMARY KEY REFERENCES contas(id),
      total INTEGER NOT NULL CHECK (total >= 0)
    ) STRICT;

CREATE TABLE recargas_de_teste (
      empresa_id INTEGER NOT NULL REFERENCES contas(id),
      operacao TEXT NOT NULL,
      valor INTEGER NOT NULL CHECK (valor > 0),
      PRIMARY KEY (empresa_id, operacao)
    ) STRICT;

CREATE INDEX vagas_empresa ON vagas (empresa_id);

CREATE INDEX candidaturas_freelancer ON candidaturas (freelancer_id);

CREATE TABLE perfis (
      conta_id INTEGER PRIMARY KEY REFERENCES contas(id) ON DELETE CASCADE,
      telefone TEXT NOT NULL,
      bairro TEXT NOT NULL,
      apresentacao TEXT NOT NULL,
      areas TEXT NOT NULL,
      experiencia TEXT NOT NULL,
      disponibilidade TEXT NOT NULL,
      segmento TEXT NOT NULL,
      site TEXT NOT NULL
    ) STRICT
  ;
