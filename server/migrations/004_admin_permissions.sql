PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS permissions (
  permission_key TEXT PRIMARY KEY,
  area TEXT NOT NULL,
  label TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role TEXT NOT NULL,
  permission_key TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(role, permission_key),
  FOREIGN KEY(permission_key) REFERENCES permissions(permission_key) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_permissions (
  user_id INTEGER NOT NULL,
  permission_key TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(user_id, permission_key),
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY(permission_key) REFERENCES permissions(permission_key) ON DELETE CASCADE
);

ALTER TABLE users ADD COLUMN phone TEXT;
ALTER TABLE users ADD COLUMN position TEXT;
ALTER TABLE users ADD COLUMN practice_area TEXT NOT NULL DEFAULT '';

ALTER TABLE courses ADD COLUMN practice_area TEXT NOT NULL DEFAULT '';
ALTER TABLE courses ADD COLUMN cover_image TEXT;
ALTER TABLE courses ADD COLUMN passing_grade INTEGER NOT NULL DEFAULT 70;
ALTER TABLE courses ADD COLUMN attendance_minimum INTEGER NOT NULL DEFAULT 0;

ALTER TABLE lessons ADD COLUMN lesson_type TEXT NOT NULL DEFAULT 'video';
ALTER TABLE lessons ADD COLUMN content TEXT NOT NULL DEFAULT '';
ALTER TABLE lessons ADD COLUMN required INTEGER NOT NULL DEFAULT 1;

ALTER TABLE live_trainings ADD COLUMN course_id INTEGER REFERENCES courses(id);
ALTER TABLE live_trainings ADD COLUMN practice_area TEXT NOT NULL DEFAULT '';
ALTER TABLE live_trainings ADD COLUMN ends_at TEXT;
ALTER TABLE live_trainings ADD COLUMN capacity INTEGER;
ALTER TABLE live_trainings ADD COLUMN attendance_minimum INTEGER NOT NULL DEFAULT 75;

CREATE TABLE IF NOT EXISTS training_rooms (
  id INTEGER PRIMARY KEY,
  training_id INTEGER NOT NULL UNIQUE,
  room_code TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK(status IN ('waiting','live','ended','cancelled')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  started_at TEXT,
  ended_at TEXT,
  FOREIGN KEY(training_id) REFERENCES live_trainings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS training_enrollments (
  id INTEGER PRIMARY KEY,
  training_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  company_id INTEGER,
  status TEXT NOT NULL DEFAULT 'enrolled' CHECK(status IN ('enrolled','removed','completed','cancelled')),
  source TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(training_id, user_id),
  FOREIGN KEY(training_id) REFERENCES live_trainings(id) ON DELETE CASCADE,
  FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(company_id) REFERENCES companies(id)
);

CREATE INDEX IF NOT EXISTS idx_user_permissions_user ON user_permissions(user_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role);
CREATE INDEX IF NOT EXISTS idx_training_enrollments_training ON training_enrollments(training_id);
CREATE INDEX IF NOT EXISTS idx_training_enrollments_user ON training_enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_training_rooms_training ON training_rooms(training_id);

INSERT OR IGNORE INTO permissions(permission_key, area, label, description) VALUES
('courses.view','Cursos','Visualizar cursos','Consultar cursos e estruturas cadastradas'),
('courses.create','Cursos','Criar curso','Cadastrar novos cursos'),
('courses.edit','Cursos','Editar curso','Alterar dados de cursos existentes'),
('courses.deactivate','Cursos','Excluir/desativar curso','Desativar cursos da plataforma'),
('courses.publish','Cursos','Publicar curso','Publicar ou retirar cursos do catálogo'),
('courses.manage_modules','Cursos','Gerenciar módulos','Criar, editar e ordenar módulos'),
('courses.manage_lessons','Cursos','Gerenciar aulas','Criar, editar e ordenar aulas'),
('courses.manage_materials','Cursos','Gerenciar materiais','Cadastrar materiais complementares'),
('courses.manage_assessments','Cursos','Gerenciar avaliações','Criar avaliações, perguntas e respostas'),
('trainings.view','Treinamentos','Visualizar treinamentos','Consultar treinamentos ao vivo'),
('trainings.create','Treinamentos','Criar treinamento','Programar treinamentos ao vivo'),
('trainings.edit','Treinamentos','Editar treinamento','Editar ou reagendar treinamentos'),
('trainings.cancel','Treinamentos','Cancelar treinamento','Cancelar treinamentos programados'),
('trainings.start','Treinamentos','Iniciar treinamento','Iniciar sala de treinamento'),
('trainings.end','Treinamentos','Encerrar treinamento','Encerrar sala de treinamento'),
('trainings.manage_enrollments','Treinamentos','Gerenciar inscritos','Adicionar ou remover inscritos'),
('trainings.view_attendance','Treinamentos','Ver presença','Consultar presença dos inscritos'),
('trainings.report','Treinamentos','Gerar relatório','Gerar relatório do treinamento'),
('users.view','Usuários','Visualizar usuários','Consultar usuários cadastrados'),
('users.create','Usuários','Criar usuários','Cadastrar usuários manualmente'),
('users.edit','Usuários','Editar usuários','Alterar dados cadastrais'),
('users.deactivate','Usuários','Desativar usuários','Ativar ou desativar acesso'),
('users.reset_password','Usuários','Redefinir senha','Gerar senha temporária'),
('users.permissions','Usuários','Alterar permissões','Gerenciar permissões individuais'),
('certificates.view','Certificados','Visualizar certificados','Consultar certificados emitidos'),
('certificates.issue','Certificados','Emitir certificado','Emitir certificados manualmente'),
('certificates.cancel','Certificados','Cancelar certificado','Cancelar certificados emitidos'),
('certificates.validate','Certificados','Validar certificado','Validar autenticidade de certificados'),
('reports.view','Relatórios','Visualizar relatórios','Consultar indicadores e relatórios'),
('reports.export','Relatórios','Exportar relatórios','Exportar dados de relatórios'),
('reports.company','Relatórios','Relatórios por empresa','Consultar relatórios corporativos'),
('reports.platform','Relatórios','Relatórios gerais','Consultar relatórios gerais da plataforma'),
('companies.view','Empresas/Hospitais','Visualizar empresas','Consultar empresas e hospitais'),
('companies.create','Empresas/Hospitais','Criar empresa','Cadastrar empresas e hospitais'),
('companies.edit','Empresas/Hospitais','Editar empresa','Alterar dados de empresas'),
('companies.manage_users','Empresas/Hospitais','Vincular colaboradores','Gerenciar colaboradores vinculados'),
('companies.view_progress','Empresas/Hospitais','Ver progresso dos colaboradores','Acompanhar progresso corporativo'),
('admin.access','Administração','Acessar painel admin','Acessar a área administrativa'),
('admin.settings','Administração','Gerenciar configurações','Alterar configurações administrativas'),
('admin.categories','Administração','Gerenciar categorias','Criar e editar categorias'),
('admin.permissions','Administração','Gerenciar permissões','Editar matriz de permissões');

INSERT OR IGNORE INTO role_permissions(role, permission_key)
SELECT 'admin', permission_key FROM permissions;

INSERT OR IGNORE INTO role_permissions(role, permission_key) VALUES
('student','courses.view'),
('student','trainings.view'),
('student','certificates.view'),
('student','certificates.validate'),
('instructor','courses.view'),
('instructor','courses.edit'),
('instructor','courses.manage_modules'),
('instructor','courses.manage_lessons'),
('instructor','courses.manage_materials'),
('instructor','courses.manage_assessments'),
('instructor','trainings.view'),
('instructor','trainings.create'),
('instructor','trainings.edit'),
('instructor','trainings.start'),
('instructor','trainings.end'),
('instructor','trainings.manage_enrollments'),
('instructor','trainings.view_attendance'),
('instructor','trainings.report'),
('instructor','certificates.view'),
('instructor','certificates.issue'),
('instructor','reports.view'),
('instructor','reports.export'),
('company','courses.view'),
('company','trainings.view'),
('company','certificates.view'),
('company','reports.view'),
('company','reports.company'),
('company','companies.view'),
('company','companies.manage_users'),
('company','companies.view_progress');
