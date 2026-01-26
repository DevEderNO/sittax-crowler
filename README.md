<div align="center">

# 🚀 Sittax Automações

**Automação Desktop para Emissão de Guias Fiscais**

[![Electron](https://img.shields.io/badge/Electron-28.0.0-47848F?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Playwright](https://img.shields.io/badge/Playwright-1.57.0-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)](https://playwright.dev/)
[![Express](https://img.shields.io/badge/Express-5.2.1-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![License](https://img.shields.io/badge/License-Proprietary-red?style=for-the-badge)]()

</div>

---

## 📋 Sobre o Projeto

O **Sittax Automações** é uma aplicação desktop desenvolvida em Electron que automatiza processos de emissão de guias fiscais. Utilizando Playwright para automação de navegadores, o sistema executa tarefas repetitivas de forma rápida, segura e confiável.

<div align="center">

![Dashboard](docs/images/dashboard.png)
_Interface moderna e intuitiva para gerenciamento de automações_

</div>

---

## ✨ Funcionalidades

| Funcionalidade                 | Descrição                                                |
| ------------------------------ | -------------------------------------------------------- |
| 🤖 **Automação DIFAL-PR**      | Emissão automática de guias DIFAL do Paraná              |
| 📊 **Progresso em Tempo Real** | Acompanhe cada etapa da automação                        |
| 📄 **Geração de PDF**          | Download automático das guias geradas                    |
| 💰 **Copia e Cola PIX**        | Extração do código PIX para pagamento                    |
| 📝 **Linha Digitável**         | Captura do código de barras para boleto                  |
| 🔗 **Deep Links**              | Integração com outros sistemas via protocolo customizado |
| 🖥️ **System Tray**             | Aplicação minimizada na bandeja do sistema               |

---

## 🏗️ Arquitetura

O projeto segue as melhores práticas de segurança do Electron, com separação clara de responsabilidades:

<div align="center">

![Arquitetura](docs/images/architecture.png)
_Arquitetura segura com isolamento de processos_

</div>

### Camadas da Aplicação

```
src/
├── main/                    # Main Process (Node.js)
│   ├── main.js              # Entry point
│   ├── config.js            # Configurações centralizadas
│   ├── window.js            # Gerenciamento de janelas
│   ├── tray.js              # System Tray
│   ├── deeplink.js          # Deep Links (sittaxautomacoes://)
│   ├── preload.js           # Context Bridge seguro
│   ├── server/              # API REST (Express)
│   ├── services/            # Serviços e Worker Manager
│   ├── workers/             # Processos de automação
│   └── automations/         # Scripts de automação
│       └── difal-pr/        # Automação DIFAL Paraná
│
└── renderer/                # Renderer Process (Browser)
    ├── index.html           # Interface principal
    └── index.css            # Estilos
```

---

## 🔄 Fluxo de Automação

<div align="center">

![Workflow](docs/images/workflow.png)
_Fluxo completo de automação fiscal_

</div>

1. **Dados de Entrada** - Usuário preenche CAD/ICMS, período, valor e data de pagamento
2. **Automação Playwright** - Sistema navega automaticamente no portal da SEFA
3. **Geração de Guia** - Documento fiscal é gerado e PDF é salvo
4. **Resultado** - PIX e linha digitável são extraídos e exibidos

---

## 🚀 Instalação

### Pré-requisitos

- [Node.js](https://nodejs.org/) 18+
- [npm](https://www.npmjs.com/) 9+

### Desenvolvimento

```bash
# Clone o repositório
git clone https://github.com/Sittax/Sittax.Automacoes.git
cd Sittax.Automacoes

# Instale as dependências
npm install

# Execute em modo desenvolvimento
npm start
```

### Build de Produção

```bash
# Build para Linux (AppImage)
npm run build

# Build para Windows (NSIS Installer)
npm run build:win

# Build para todas as plataformas
npm run build:all
```

---

## 🔒 Segurança

O projeto implementa as melhores práticas de segurança do Electron:

- ✅ `contextIsolation: true` - Isolamento de contexto habilitado
- ✅ `nodeIntegration: false` - Sem acesso direto ao Node.js no renderer
- ✅ `sandbox: true` - Processo renderer em sandbox
- ✅ **Context Bridge** - Comunicação segura via IPC tipado
- ✅ **Validação de dados** - Todos os inputs são validados no Main Process

---

## 🛠️ Tecnologias

| Tecnologia           | Versão | Uso                  |
| -------------------- | ------ | -------------------- |
| **Electron**         | 28.0.0 | Framework desktop    |
| **Playwright-Core**  | 1.57.0 | Automação de browser |
| **Express**          | 5.2.1  | API REST interna     |
| **electron-builder** | 25.1.8 | Build e distribuição |

---

## 📡 API

O servidor Express interno expõe endpoints para automação:

```http
POST /difal-pr
Content-Type: application/json

{
  "cadIcms": "9105400923",
  "periodo": "08/2025",
  "valor": "15.17",
  "dataPagamento": "27/01/2026"
}
```

**Resposta de Sucesso:**

```json
{
  "sucesso": true,
  "pixCopiaCola": "00020101021126...",
  "linhaDigitavel": "23793.38128 60055...",
  "urlPdf": "file:///path/to/guia.pdf"
}
```

---

## 🔗 Deep Links

A aplicação suporta deep links para integração externa:

```
sittaxautomacoes://difal-pr?cadIcms=123&periodo=01/2026&valor=100&dataPagamento=15/02/2026
```

---

## 📁 Estrutura de Diretórios

```
sittax-automacoes/
├── assets/              # Ícones e recursos
│   ├── icon.ico         # Ícone Windows
│   └── icon.png         # Ícone Linux
├── dist/                # Builds de produção
├── docs/                # Documentação
│   └── images/          # Imagens do README
├── src/                 # Código fonte
│   ├── main/            # Main Process
│   └── renderer/        # Renderer Process
└── package.json         # Configurações do projeto
```

---

## 👥 Contribuição

Este é um projeto proprietário da **Sittax**. Para contribuições internas, siga o fluxo padrão de Pull Requests.

---

## 📄 Licença

Este software é propriedade da **Sittax** e seu uso está sujeito aos termos de licenciamento da empresa.

---

<div align="center">

**Desenvolvido com ❤️ pela Sittax**

</div>
