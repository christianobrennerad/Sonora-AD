# Sonora AD

**O cinema se sente.**

Plataforma web de acessibilidade audiovisual que permite acompanhar mostras e exibições com audiodescrições pré-gravadas, sincronizadas com a sessão e reproduzidas diretamente no dispositivo do visitante.

![Versão](https://img.shields.io/badge/versão-4.9.7-yellow)
![Status](https://img.shields.io/badge/status-MVP%20acadêmico-blue)
![Python](https://img.shields.io/badge/Python-3.10%2B-blue)
[![Testes](https://github.com/christianobrennerad/Sonora-AD/actions/workflows/quality.yml/badge.svg)](https://github.com/christianobrennerad/Sonora-AD/actions/workflows/quality.yml)

**[Acessar plataforma](https://sonoraad-cinema.onrender.com/) · [Área do visitante](https://sonoraad-cinema.onrender.com/ouvir) · [Administração](https://sonoraad-cinema.onrender.com/admin)**

## Comece por aqui

- **Visitantes:** abra [a sessão](https://sonoraad-cinema.onrender.com/ouvir), conecte os fones e use **Testar áudio**. Toque em **Ativar audiodescrição** e aguarde a exibição.
- **Organização:** use o [painel administrativo](https://sonoraad-cinema.onrender.com/admin) para publicar a programação, preparar as faixas e ensaiar antes de compartilhar o QR Code.
- **Validação:** consulte os [resultados dos testes](docs/TESTES_E_HOMOLOGACAO.md), a [matriz de acessibilidade](docs/VALIDACAO_WCAG_22_AA.md) e as [telas dos bugs](docs/evidencias/4.9.6/README.md).

## Atualizações recentes

| Versão | Mudanças |
| --- | --- |
| **4.9.7** | Avatar da Iris visível no botão do cabeçalho em telas móveis. |
| **4.9.6** | Ajuste do seletor de velocidade da leitura em telas estreitas com texto a 200%. Relatório de testes, evidências antes e depois e roteiro de tecnologias assistivas reunidos no repositório. |
| **4.9.5** | A Iris passou a usar um diálogo com foco restrito e retorno ao acionador. Home, sessão, login e painel passaram a ter títulos de aba próprios. |
| **4.9.4** | O link do QR Code passou a abrir a sessão diretamente. Ativação, teste de áudio e estado de espera ficaram em primeiro plano. |

## Sobre o projeto

O Sonora AD nasceu no ambiente universitário para ampliar a autonomia de pessoas cegas e com baixa visão no acesso à cultura. A proposta combina audiodescrição, programação digital acessível e tecnologia assistiva em uma interface responsiva, sem exigir instalação ou cadastro do público.

O projeto está em desenvolvimento e validação acadêmica. A utilização em eventos depende de solicitação prévia, análise de demanda e viabilidade técnica e operacional. Ainda não integra redes comerciais de cinema ou streaming.

## Funcionalidades

| Área | Recursos |
| --- | --- |
| Visitante | Acesso por QR Code ou link; Wi-Fi e dados móveis; audiodescrição sincronizada; programação em texto e voz; teste de fones; ajuste fino de -3 a +3 segundos. |
| Acessibilidade | Temas claro e escuro, contraste, ampliação e espaçamento de texto, modo simplificado, suporte semântico a leitores de tela, redução de movimento, leitura opcional, vibração e manutenção da tela ativa quando suportadas. |
| Iris | Assistente híbrida com perguntas por texto e voz, orientações de uso, comandos locais, diagnóstico guiado, audiodescrição do avatar e integração opcional com Gemini. |
| Administração | Cadastro e ordenação de curtas e mídias; publicação do programa; QR Code; controle de sessão; ensaio; indicadores de conexão, prontidão e desvio estimado. |
| Avaliação | Questionário voluntário e anônimo, indicadores agregados, relatório administrativo, exportações CSV e JSON e impressão/PDF pelo navegador. |
| Resiliência | WebSocket, contingência HTTP, reconexão progressiva, descarte de estados antigos durante conexão, tratamento de falhas de mídia e cache estático versionado. |

## Área do visitante — telas e funcionalidades

A [sessão de audiodescrição](https://sonoraad-cinema.onrender.com/ouvir) pode ser acessada por QR Code ou link, sem cadastro ou instalação.

| Tela / módulo | Funcionalidade |
| --- | --- |
| Página inicial | Entrada na sessão, informações sobre o projeto e acesso à Iris. |
| Sessão | Estado da conexão, curta atual, ativação da AD e teste de fones. |
| Apresentação do curta | Sinopse, temática, créditos e aviso de conteúdo, com leitura pela Iris quando disponível. |
| Reprodução | Áudio sincronizado, tempo decorrido e duração, controlados pela sessão. |
| Programa | Programa completo e ordem de exibição, em texto e leitura por voz. |
| Acessibilidade | Tema claro/escuro/sistema, contraste, paletas, ampliação até 200%, espaçamento, modo simplificado, redução de movimento e preferências de voz. |
| Iris | Diálogo acessível, perguntas por texto/voz conforme suporte, orientações e audiodescrição do avatar. |
| Preparação | Teste de fones, diagnóstico, tutorial, tela ativa e preparação/cache de áudios. |
| Sincronização | Volume quando suportado, ajuste fino de −3 a +3 segundos e nova sincronização. |
| Avaliação | Questionário voluntário e anônimo sobre experiência, autonomia e dificuldades. |

### Galeria de telas do visitante

As capturas de demonstração são produzidas pelo [teste Playwright](tests/browser/visitor-documentation.spec.js) com conteúdo fictício em ambiente isolado. As imagens abaixo foram geradas em teste automatizado aprovado ([execução da galeria](https://github.com/christianobrennerad/Sonora-AD/actions/runs/47875825210)). Veja também as [capturas históricas reais da Iris e da acessibilidade](docs/evidencias/4.9.6/README.md).

<!-- visitor-gallery-start -->

#### Página inicial

![Página inicial](docs/screenshots/visitor/01-home.png)

[Abrir imagem original](docs/screenshots/visitor/01-home.png)


#### Sessão em espera

![Sessão em espera](docs/screenshots/visitor/02-sessao.png)

[Abrir imagem original](docs/screenshots/visitor/02-sessao.png)


#### Configurações de acessibilidade

![Configurações de acessibilidade](docs/screenshots/visitor/03-acessibilidade.png)

[Abrir imagem original](docs/screenshots/visitor/03-acessibilidade.png)


#### Diálogo da Iris

![Diálogo da Iris](docs/screenshots/visitor/04-iris.png)

[Abrir imagem original](docs/screenshots/visitor/04-iris.png)


#### Apresentação do curta

![Apresentação do curta](docs/screenshots/visitor/05-apresentacao.png)

[Abrir imagem original](docs/screenshots/visitor/05-apresentacao.png)


#### Programa do evento

![Programa do evento](docs/screenshots/visitor/06-programa.png)

[Abrir imagem original](docs/screenshots/visitor/06-programa.png)


#### Ajuda e preparação

![Ajuda e preparação](docs/screenshots/visitor/07-preparacao.png)

[Abrir imagem original](docs/screenshots/visitor/07-preparacao.png)


#### Controles de áudio

![Controles de áudio](docs/screenshots/visitor/08-sincronizacao.png)

[Abrir imagem original](docs/screenshots/visitor/08-sincronizacao.png)


#### Sessão em reprodução

![Sessão em reprodução](docs/screenshots/visitor/09-reproducao.png)

[Abrir imagem original](docs/screenshots/visitor/09-reproducao.png)


#### Avaliação da experiência

![Avaliação da experiência](docs/screenshots/visitor/10-avaliacao.png)

[Abrir imagem original](docs/screenshots/visitor/10-avaliacao.png)


<!-- visitor-gallery-end -->

Para gerar a galeria: instale as dependências de desenvolvimento, Chromium e FFmpeg e execute `npx playwright test tests/browser/visitor-documentation.spec.js`. As capturas ficam em `artifacts/visitor-screens/`.

### Jornada do visitante

```mermaid
flowchart TD
 A[QR Code ou link] --> B[Conectar fones e testar áudio]
 B --> C[Ativar audiodescrição]
 C --> D[Consultar programa ou Iris]
 D --> E[Ouvir apresentação do curta]
 E --> F[Receber áudio sincronizado]
 F --> G[Ajustar sincronização se necessário]
 G --> H[Próximo curta ou avaliação final]
```

A ativação inicial exige interação do visitante. A reprodução de voz e o funcionamento em segundo plano variam por navegador; a AD tem prioridade sobre a Iris. A sincronização ao vivo requer conexão mesmo com os áudios previamente armazenados. A compatibilidade com tecnologias assistivas deve ser confirmada em dispositivos reais.

## Área administrativa — telas e funcionalidades

A [central do organizador](https://sonoraad-cinema.onrender.com/admin) é restrita. A sessão de administração expira em oito horas. O visitante não precisa criar conta.

| Tela / módulo | Controles e finalidade |
| --- | --- |
| 01 · Login | Chave administrativa, mostrar/ocultar senha e entrada protegida. |
| 02 · Central da mostra | Indicadores de armazenamento, conexão, prontidão de áudio e desvio de sincronização. |
| 03 · Cadastro de curta | Título, modo de projeção, MP3 e MP4 quando aplicável; cancelar cadastro. |
| 04 · Gerenciar curta | Selecionar, editar título/sinopse/informações, atualizar MP3, subir/descer e remover com confirmação. |
| 05 · Ficha técnica | Sinopse, temática, equipe de elaboração, orientação e aviso de conteúdo. |
| 06 · Controle da exibição | Iniciar/retomar, pausar, ajustar posição, linha do tempo, repetir apresentação da Iris, próximo curta, teste local e encerramento. |
| 07 · Programa do evento | Nome e texto completo do programa, publicação para visitantes. |
| 08 · Avaliações | Total de respostas, satisfação, distribuição, notas por critério, autonomia, dificuldades, CSV, JSON e impressão/PDF. |
| 09 · Segurança | Alteração de senha, confirmação e logout; revogação das outras sessões após troca de senha. |
| QR Code | Geração, download e link acessível da sessão. |

### Galeria de telas administrativas

Capturas reais da interface em ambiente isolado de testes com dados fictícios, sem credenciais visíveis. Fonte: [execução validada nº 233](https://github.com/christianobrennerad/Sonora-AD/actions/runs/47872453263).

#### Login administrativo

![ Login administrativo ](docs/screenshots/admin/01-login.png)

[Abrir imagem em tamanho original](docs/screenshots/admin/01-login.png)


#### Painel administrativo completo

![ Painel administrativo completo ](docs/screenshots/admin/02-painel.png)

[Abrir imagem em tamanho original](docs/screenshots/admin/02-painel.png)


#### Cadastro de curta

![ Cadastro de curta ](docs/screenshots/admin/03-cadastro.png)

[Abrir imagem em tamanho original](docs/screenshots/admin/03-cadastro.png)


#### Gerenciamento de curta

![ Gerenciamento de curta ](docs/screenshots/admin/04-gerenciamento.png)

[Abrir imagem em tamanho original](docs/screenshots/admin/04-gerenciamento.png)


#### Ficha técnica

![ Ficha técnica ](docs/screenshots/admin/05-ficha-tecnica.png)

[Abrir imagem em tamanho original](docs/screenshots/admin/05-ficha-tecnica.png)


#### Controle da exibição externa

![ Controle da exibição externa ](docs/screenshots/admin/06-controle.png)

[Abrir imagem em tamanho original](docs/screenshots/admin/06-controle.png)


#### Programa do evento

![ Programa do evento ](docs/screenshots/admin/07-programa.png)

[Abrir imagem em tamanho original](docs/screenshots/admin/07-programa.png)


#### Relatório de avaliações

![ Relatório de avaliações ](docs/screenshots/admin/08-avaliacoes.png)

[Abrir imagem em tamanho original](docs/screenshots/admin/08-avaliacoes.png)


#### Alteração de senha

![ Alteração de senha ](docs/screenshots/admin/09-senha.png)

[Abrir imagem em tamanho original](docs/screenshots/admin/09-senha.png)


Para reproduzir a galeria, execute `npx playwright test tests/browser/admin-documentation.spec.js` após instalar as dependências descritas neste README.

### Fluxo de operação administrativa

```mermaid
flowchart TD
 A[Login protegido] --> B[Central da mostra]
 B --> C[Cadastro e ficha técnica]
 C --> D[Ordenar e publicar programa]
 D --> E[Gerar QR Code]
 E --> F[Ensaio e monitoramento]
 F --> G[Selecionar curta e apresentar com Iris]
 G --> H[Iniciar junto ao telão]
 H --> I[Pausar ou ajustar se necessário]
 I --> J[Próximo curta ou encerrar]
 J --> K[Relatório de avaliação]
```

Na projeção externa, o operador deve iniciar e pausar o áudio em sincronia com o telão. A apresentação automática da Iris depende da ativação de áudio e da síntese de voz do navegador; não é uma garantia de reprodução de voz em todos os dispositivos. O armazenamento permanente, quando configurado, é destinado ao modo externo com MP3, não à projeção integrada com MP4.

## Iris — assistente de acessibilidade

<img src="web/iris-avatar-v47.png" width="180" alt="Iris, personagem com cabelos cacheados volumosos, óculos escuros, fones pretos e amarelos e jaqueta jeans.">

A Iris combina dois mecanismos:

- **Local (padrão):** respostas guiadas, informações cadastradas, comandos determinísticos e orientações de acessibilidade. Funciona sem API generativa.
- **Generativo (opcional):** Google Gemini, com contexto limitado da conversa e do programa publicado, mediante configuração do servidor e autorização do visitante.

O modelo generativo não possui ferramentas de escrita nem permissão para operar a sessão. Não observa o ambiente físico, não vê o filme ao vivo e pode cometer erros. Quando indisponível ou durante a exibição, as perguntas usam o mecanismo local. A audiodescrição do filme tem prioridade sobre a fala da assistente.

A própria Iris possui uma audiodescrição oficial, acessível pelo botão **Ouvir minha audiodescrição**, por texto e por perguntas sobre sua aparência. A síntese de voz e o reconhecimento de fala dependem dos recursos do navegador e das permissões do dispositivo.

### Configurar a IA generativa

Crie uma chave em [Google AI Studio](https://aistudio.google.com/apikey) e configure as variáveis no ambiente do servidor:

| Variável | Valor |
| --- | --- |
| `IRIS_AI_ENABLED` | `1` para habilitar; `0` para desabilitar |
| `IRIS_GEMINI_API_KEY` | Chave secreta do projeto Google |
| `IRIS_AI_MODEL` | `gemini-2.5-flash-lite` (padrão configurado) |

Utilize um projeto elegível para a modalidade gratuita se não desejar cobrança. Verifique a disponibilidade do modelo e as cotas na sua conta. O limite interno é de 60 solicitações por hora por instância, duas simultâneas e intervalo de cinco segundos por IP; não constitui teto financeiro persistente.

Não inclua dados pessoais na conversa ou no contexto publicado. Na modalidade gratuita, o provedor pode utilizar conteúdo enviado para melhorar seus produtos. A opção generativa requer consentimento; sem autorização ou chave, permanece o modo local. Não existe fallback para OpenAI paga.

## Como funciona

```mermaid
flowchart TD
    A[Organizador: cadastra programa e MP3] --> B[Servidor FastAPI]
    C[Operador: inicia, pausa e ajusta a sessão] --> B
    B -->|WebSocket / HTTP| D[Visitante: navegador]
    D --> E[Áudio sincronizado nos fones]
    D --> F[Iris: regras e comandos locais]
    F -->|Autorização e disponibilidade| G[Gemini: resposta contextual]
    G --> F
    D --> H[Avaliação anônima]
    H --> B
```

No modo independente, a projeção ocorre externamente: o operador inicia e pausa a sessão em sincronia com o filme. O visitante recebe o relógio da sessão pelo servidor. Não há reconhecimento acústico ou análise automática da projeção. O modo integrado com vídeo também está disponível.

## Executar localmente

Requisitos: Python 3.10+, navegador moderno e, para preparação de mídia, FFmpeg/FFprobe.

Use `iniciar-windows.bat` no Windows ou `./iniciar-linux-macos.sh` no Linux/macOS. Alternativamente:

```bash
python -m venv .venv
# Ative o ambiente virtual conforme o sistema operacional.
pip install -r requirements.txt
python server.py
```

Acesse [localhost:8000/admin](http://localhost:8000/admin). Se não houver credencial configurada, use a chave inicial exibida no terminal. Os visitantes podem usar o endereço da máquina na mesma rede Wi-Fi, observadas as regras de firewall. Não exponha diretamente um servidor HTTP à internet.

### Hospedagem pública

O projeto possui Dockerfile e está hospedado no Render.

| Variável | Finalidade |
| --- | --- |
| `CINE_PUBLIC_URL` | Origem HTTPS pública, sem caminho |
| `CINE_TOKEN` | Credencial administrativa inicial forte e secreta |
| `CINE_DATA` | Diretório de dados, preferencialmente persistente |
| `PORT` | Porta fornecida pelo ambiente |
| `SONORA_PASSWORD_RESET` | Revisão de recuperação da credencial administrativa |

A persistência opcional usa Supabase (`SUPABASE_URL`, `SUPABASE_SECRET_KEY` ou `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_BUCKET`). O painel informa se o catálogo permanente está confirmado. O modo permanente suporta áudio MP3 na projeção externa. As chaves são exclusivas do servidor.

Utilize apenas uma instância/processo enquanto a sessão estiver em memória. A hospedagem gratuita pode suspender o serviço e perder arquivos em novas implantações; preserve as mídias originais e considere armazenamento persistente para operação regular. GitHub Pages não executa o backend Python. Para ensaios temporários, um túnel HTTPS pode permitir testes via dados móveis, sem garantia de endereço permanente.

**Segurança:** nunca publique chaves, senhas ou arquivos de dados no GitHub. O painel usa autenticação, sessão HttpOnly e senha interna com hash PBKDF2-HMAC-SHA256 e salt. A recuperação de acesso exige atualizar a revisão `SONORA_PASSWORD_RESET` com `CINE_TOKEN` definido e implantar novamente; mantenha a senha secreta.

## Guia de operação da mostra

A quantidade e a duração dos curtas são ajustáveis; confira a duração real do arquivo e a correspondência com a projeção.

1. Prepare uma faixa MP3 integral por curta, com silêncios e duração correspondente ao filme.
2. Cadastre e ordene os títulos, carregue as faixas e publique a programação.
3. Faça um ensaio antes de abrir a sessão ao público.
4. Compartilhe o QR Code e também o link acessível `/ouvir`. Ofereça apoio presencial.
5. Oriente os visitantes a conectar os fones, testar o áudio e ativar a audiodescrição.
6. Inicie, pause e retome em sincronia com a projeção; acompanhe os indicadores de conexão e desvio.
7. Selecione o próximo curta na ordem programada e encerre a sessão ao final para disponibilizar a avaliação voluntária.

Para montar faixas a partir de trechos, instale FFmpeg/FFprobe e adapte `tools/trechos-exemplo.json`:

```bash
python tools/montar_audio.py filme.mp4 trechos.json descricao.mp3
```

A ferramenta preenche silêncios e rejeita sobreposições. A produção editorial da audiodescrição continua sendo uma atividade humana especializada.

## Tecnologias e estrutura

| Camada | Tecnologia |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, FastAPI, Uvicorn |
| Sincronização | WebSocket e HTTP |
| Voz | Web Speech API, conforme suporte do navegador |
| IA opcional | Google Gemini API |
| Hospedagem | Docker, Render |
| Qualidade | pytest, Playwright, axe-core e GitHub Actions |

```text
Sonora-AD/
├── web/          # Interface, avatar, manifesto e service worker
├── private/      # Interfaces administrativas protegidas
├── tools/        # Utilitários de preparação das faixas
├── tests/        # Testes automatizados
├── features/     # Cenários de comportamento
├── docs/         # Documentação e histórico
├── .github/      # Fluxo de qualidade
├── server.py     # Servidor e APIs
└── Dockerfile    # Implantação em contêiner
```

## Qualidade e acessibilidade

```bash
pip install -r requirements-dev.txt
python -m pytest -q
node --check web/app.js
node --check web/sw.js
npm install --ignore-scripts
npx playwright install chromium
npx playwright test
npx cucumber-js --config cucumber.cjs
```

O fluxo de qualidade do GitHub executa verificações de backend, sintaxe JavaScript e testes de navegador com acessibilidade automatizada. Consulte o resultado atual em [Actions](https://github.com/christianobrennerad/Sonora-AD/actions).

A meta de acessibilidade é WCAG 2.2 AA, sem alegação de certificação. Ainda são necessários testes reais com leitores de tela, dispositivos móveis, conexões variadas, participantes e acessos simultâneos. Reprodução em segundo plano, autoplay, cache e voz dependem do navegador; não há garantia de funcionamento offline ou precisão absoluta de sincronização.

## Documentação

- [Auditoria técnica e prioridades](docs/AUDITORIA_TECNICA.md)

- [Histórico de versões](docs/CHANGELOG.md)
- [Manual técnico original e detalhes de operação](docs/REFERENCIA_TECNICA.md)
- [Cenários BDD](docs/BDD.md)
- [Registro de falhas e correções](docs/REGISTRO_DE_CORRECOES.md)
- [Testes manuais e automatizados](docs/TESTES_E_HOMOLOGACAO.md)
- [Telas de bugs e retestes](docs/evidencias/4.9.6/README.md)
- [Homologação histórica](docs/HOMOLOGACAO_3.md)
- [Matriz WCAG 2.2 AA e histórico dos retestes](docs/VALIDACAO_WCAG_22_AA.md)
- [Leitores de tela](docs/LEITORES_DE_TELA.md)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria/)
- [Heurísticas de usabilidade de Nielsen](https://www.nngroup.com/articles/ten-usability-heuristics/)

## Próximas etapas

- Medir estabilidade e sincronização em sessões reais.
- Realizar avaliação prática de acessibilidade e usabilidade.
- Aprimorar armazenamento persistente, backup e recuperação integral.
- Evoluir a gestão de múltiplos eventos e perfis de acesso.
- Validar o comportamento da Iris generativa, seus limites e consumo.

---

**Sonora AD · Tecnologia, acessibilidade e inclusão cultural.**

Projeto independente em desenvolvimento e validação acadêmica. © 2026.

## Política de QA e bugs

Consulte [a política obrigatória](docs/POLITICA_QA.md), [o modelo de bug report](docs/bugs/TEMPLATE.md) e [o mapa de ocorrências](docs/bugs/map.json). A CI gera `artifacts/BUG_REPORT.md` e `artifacts/ocorrencias.json`; vincule IDs OCC aos bugs confirmados no mapa e registre retestes. Os testes usam servidor local isolado; não exigem proxy pessoal. Configuração de rede opcional deve vir do ambiente, nunca de credenciais no Git. Não execute testes de escrita contra produção.


### Sessão individual
Na página inicial ou em `/ouvir`, selecione **Assistir aos curtas individualmente**. O catálogo oferece audiodescrição em MP3 e, quando publicado, MP4 sem áudio, sincronizado pelo player com o MP3 já cadastrado. A exceção é Contra a corrente, cujo vídeo conserva a faixa sonora e pode ser reproduzido separadamente da audiodescrição. A sessão individual não altera o relógio da mostra. No ADM, em Gerenciar curta (exibição externa), use Adicionar vídeo acessível individual; limite de entrada de 1 GiB (1.024 MiB) para MP4/MOV, publicação somente com autorização. O servidor mantém o arquivo de saída dentro do limite do armazenamento privado (normalmente 30 MiB; até 45 MiB quando negociado) e remove o áudio dos demais curtas. Vídeos grandes podem ser recodificados com resolução e taxa de quadros reduzidas; a conversão tem limite de 30 minutos e exige espaço temporário. MP3 continua limitado a 30 MiB. O arquivo original de 1 GiB não é armazenado integralmente. O MP3 é o relógio mestre; confira se a duração e o início das duas mídias correspondem. O bucket privado deve aceitar `video/mp4`, além dos tipos atuais. O vídeo permanece independente da faixa ao vivo.

### Download de mídia pelo ADM
Em **Gerenciar curta → Baixar arquivos**, o administrador pode salvar o MP3 e o MP4 cadastrados separadamente. O download usa uma rota autenticada, sem cache, e nomes derivados do título do curta. O vídeo individual é a versão sem áudio armazenada após processamento; a faixa original descartada não é recuperável por este recurso. A mídia de reprodução pública continua disponível pelas rotas já existentes.

### Velocidade da audiodescrição individual
O visitante pode escolher 0,5×, 0,75×, 1×, 1,25×, 1,5×, 1,75× ou 2×, restaurar 1× e manter a preferência local no dispositivo. A imagem acompanha a velocidade do MP3; a preservação do tom da voz depende do navegador. A sessão ao vivo permanece em 1×, sem alterar as preferências independentes de leitura e Iris.
