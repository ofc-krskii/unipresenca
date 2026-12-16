# UniPresença — Plataforma Universitária de Gestão e Confirmação Digital de Presenças

**UniPresença** é uma plataforma académica corporativa, moderna e premium desenvolvida para instituições de ensino superior gerirem de forma inteligente as suas estruturas letivas, turmas, cadeiras, assiduidade e confirmação digital de presenças em tempo real.

O sistema baseia-se fielmente na identidade visual dos **4 perfis de utilizador** apresentados no mockup de referência, oferecendo uma experiência consistente, responsiva (desktop, tablet e mobile) e com dados reais persistidos em base de dados relacional através do **Prisma ORM**.

---

## 📸 Painéis e Perfis de Utilizador (Mockup de Referência)

| Perfil | Descrição e Âmbito | Credenciais de Teste |
| :--- | :--- | :--- |
| 👑 **Coordenador (Admin)** | Gerencia todo o sistema académico, turmas, cadeiras, professores, matrículas de alunos, relatórios institucionais e políticas de assiduidade. | `coordenador@unipresenca.edu` / `password123` |
| 👩‍🏫 **Professor** | Gerencia as suas turmas atribuídas, cria e abre listas de presença, monitoriza assinaturas em tempo real, retifica registos com auditoria e lança notas. | `silvia@unipresenca.edu` / `password123` |
| 👥 **Aluno (Delegado)** | Estudante nomeado com permissões delegadas para criar e abrir listas de presença da sua turma e acompanhar a comparência dos colegas. | `delegado@unipresenca.edu` / `password123` |
| 🎓 **Aluno (Normal)** | Interface mobile-first otimizada onde o estudante clica no botão proeminente **"ASSINAR DIGITALMENTE"**, validando a sua presença instantaneamente. | `estudante@unipresenca.edu` / `password123` |

> 💡 **Dica de Avaliação:** A barra de navegação superior inclui um **seletor rápido de perfil (Pills de 1 clique)** que permite alternar instantaneamente entre os 4 painéis para demonstrar todas as funcionalidades sem necessidade de efetuar logout manual!

---

## 🎨 Identidade Visual e Design System

- **Primary:** `#123B72` (Azul Marinho Académico)
- **Secondary:** `#2563EB` (Azul Real Vibrante)
- **Background:** `#F5F7FB` (Cinza-azulado Suave e Limpo)
- **Surface:** `#FFFFFF`
- **Text:** `#14213D` (Tipografia escura de alto contraste)
- **Muted:** `#64748B`
- **Success:** `#16A36A` (Verde Esmeralda para Assinaturas Válidas e Status Aberto)
- **Warning:** `#EBAA35` (Âmbar para Alertas de Frequência < 75%)
- **Danger:** `#DC4545` (Vermelho para Faltas e Ações Destrutivas)
- **Tipografia:** Inter & Poppins
- **Bordas:** Arredondadas entre `12px` e `24px` (`rounded-2xl`, `rounded-3xl`), sombras subtis de elevação e transições fluidas.

---

## 🛠️ Stack Tecnológica

### Frontend
- **React 18** com **TypeScript**
- **Vite** (Build ultra-rápido)
- **Tailwind CSS** com sistema de tokens customizados
- **Lucide React** (Ícones modernos e consistentes)
- **React Router 6** (Rotas protegidas com base em perfis RBAC)
- **Recharts** (Gráficos analíticos de assiduidade mensal e por turma)
- **Canvas Confetti** (Efeito de celebração visual ao assinar presença)
- **jsPDF & jspdf-autotable** (Exportação de relatórios e folhas de presença em PDF)
- **xlsx** (Exportação de dados para folhas de cálculo Excel)
- **PWA (Progressive Web App)** com manifesto e suporte offline via `vite-plugin-pwa`

### Backend
- **Node.js** com **NestJS** (Arquitetura modular orientada a serviços e controladores)
- **Prisma ORM** (Mapeamento relacional com suporte nativo a SQLite e PostgreSQL)
- **JWT & Passport** (Autenticação segura via Bearer Tokens)
- **RBAC (Role-Based Access Control)** com Guards `@Roles('COORDINATOR', 'PROFESSOR', ...)`
- **Bcryptjs** (Hashing unidirecional de palavras-passe)
- **Class-Validator & Class-Transformer** (Validação estrita de DTOs)
- **Swagger / OpenAPI** (Documentação interativa em `/api/docs`)
- **Audit Logging** (Trilho de auditoria persistido para todas as retificações e assinaturas)

---

## 🗄️ Modelo de Dados (Prisma)

Entidades normalizadas com chaves estrangeiras, índices e restrições de integridade:

- `Department`: Configurações institucionais e taxa mínima de assiduidade regulamentar (padrão 75%).
- `User`: Contas com papéis (`COORDINATOR`, `PROFESSOR`, `DELEGATE`, `STUDENT`), nº mecanográfico, avatar e estado ativo.
- `AcademicYear`: Anos letivos (ex: 2025/2026).
- `Class`: Turmas (ex: "1º Ano - Informática", "2º Ano - Gestão", "3º Ano - Redes") com turnos e salas.
- `Subject`: Cadeiras/Disciplinas curriculares com carga horária e créditos ECTS.
- `ClassEnrollment`: Matrículas de estudantes nas turmas.
- `SubjectAssignment` & `ProfessorAssignment`: Atribuição de cadeiras a turmas e docentes.
- `Delegate`: Nomeação de delegados de turma com privilégios específicos (abertura de listas, lançamento de notas).
- `AttendanceList`: Sessões de presença com estados (`SCHEDULED`, `OPEN`, `CLOSED`, `CANCELLED`), tipo de sessão e horário.
- `AttendanceRecord`: Registo único de presença por aluno e lista, com carimbo de data/hora (`signedAt`), método (`DIGITAL_STUDENT`, `MANUAL_PROFESSOR`) e IP/User-Agent.
- `Grade`: Pauta de avaliações contínuas (P1, P2, Trabalhos, Exames) com cálculo de situação.
- `Notification`: Sistema de notificações em tempo real.
- `AuditLog`: Registo imutável de todas as ações sensíveis no sistema.

---

## 🚀 Como Executar o Projeto

### Pré-requisitos
- Node.js (v18 ou superior instalado)
- npm ou pnpm

### 1. Início Rápido (1 Clique no Windows)
Basta clicar duas vezes no ficheiro executável:
```cmd
start.bat
```
Ou via PowerShell:
```powershell
.\start.ps1
```
Isto iniciará automaticamente o Backend na porta `3000` e o Frontend na porta `5173`.

---

### 2. Execução Manual

#### A. Backend
```bash
cd backend
npm install
npm run prisma:push    # Sincroniza o esquema da base de dados dev.db
npm run prisma:seed    # Popula dados reais para os 4 perfis
npm run start:dev      # Inicia em http://localhost:3000
```
- API REST: `http://localhost:3000/api`
- Swagger Docs: `http://localhost:3000/api/docs`

#### B. Frontend
```bash
cd frontend
npm install
npm run dev            # Inicia o Vite em http://localhost:5173
```
Abra o navegador em `http://localhost:5173`.

---

## 📋 Demonstração Passo a Passo das Funcionalidades

1. **Assinatura Digital de Presença (Perfil Estudante):**
   - No topo do painel, selecione o perfil **Aluno**.
   - No card central de **"Lista de Presença"** (Informática - Turma 1º Ano), clique no botão azul **"Assinar Digitalmente"**.
   - O sistema valida a autenticação, carimba o timestamp exato, impede assinaturas duplicadas, dispara a animação de confetes e atualiza instantaneamente a taxa de frequência pessoal para 100%!

2. **Acompanhamento em Tempo Real (Perfil Professor):**
   - Alterne para o perfil **Professor**.
   - Observe o contador dinâmico (ex: `17 / 22 alunos presentes`), a barra de progresso colorida e a lista com os alunos que assinaram digitalmente com os respetivos horários.
   - Clique em **"Retificar"** em qualquer registo para testar o sistema de auditoria obrigatório (ex: justificar falta com registo no Audit Log).
   - Feche ou reabra a lista através dos botões dedicados.

3. **Criação de Listas por Delegados (Perfil Delegado):**
   - Alterne para o perfil **Delegado**.
   - Visualize as listas autorizadas da turma e clique em **"+ Criar Lista"** para abrir uma nova chamada letiva.

4. **Gestão Institucional e Relatórios (Perfil Coordenador):**
   - Alterne para o perfil **Coordenador**.
   - Consulte o gráfico analítico de frequência mensal, aceda a **Turmas** para matricular estudantes, a **Cadeiras** para vincular planos letivos e a **Relatórios** para exportar relatórios completos em formato **PDF** ou **Excel**.
