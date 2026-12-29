# 11 - Segurança e privacidade

Normativo: as regras abaixo (**SEC-xx**) são **obrigatórias** e fazem parte da definição de pronto. Violação é bug de prioridade máxima. Revisar com especialista antes do lançamento comercial (M6).

## Princípios

1. **Os dados do usuário não saem da máquina dele.** Projetos contêm dados de clientes (endereços, nomes, plantas de residências). Por padrão nada disso é enviado a lugar nenhum.
2. **Coletar o mínimo, guardar o mínimo, pelo menor tempo.**
3. **Seguro por padrão**: tudo que envia dado, abre porta ou executa código vem desligado/negado até ser necessário.
4. **Defesa em profundidade**: nunca depender de uma única camada.
5. **Falhar fechado**: na dúvida, negar e avisar.
6. **Menor privilégio** em processos, banco, chaves e permissões.
7. **Entrada externa é hostil**: arquivos, IPC, rede, pacotes de conteúdo.

## A. Vazamento de dados do usuário (prioridade máxima)

| ID | Regra |
|---|---|
| SEC-01 | O app **nunca** envia conteúdo de projeto (geometria, nomes, endereços, texto, miniaturas, nomes/caminhos de arquivo) a nenhum servidor. Qualquer exceção futura (backup em nuvem, compartilhamento) exige ADR, consentimento explícito e criptografia. |
| SEC-02 | **Telemetria e relatórios de erro são opt-in**, desligados por padrão, com **lista de eventos permitidos** (allowlist) documentada. Sem conteúdo de projeto, sem nomes ou caminhos de arquivo, sem texto digitado pelo usuário. ID anônimo, rotacionável. |
| SEC-03 | **Logs** são locais, estruturados e com redação automática (caminhos de usuário, e-mails, nomes de projeto). Nunca registrar conteúdo de projeto, tokens ou chaves. O usuário pode ver e apagar. |
| SEC-04 | **Relatório de erro** (até o M6 não há envio: é um arquivo local que o usuário anexa se quiser; depois, só se optar por enviar) passa por limpeza: remove caminhos absolutos (contêm nome de usuário do Windows), dados de projeto e variáveis de ambiente; o usuário vê o conteúdo antes de enviar. |
| SEC-05 | **Metadados em arquivos compartilhados**: o arquivo de projeto guarda apenas caminhos **relativos** e nenhum caminho absoluto, nome de máquina ou usuário do sistema. Oferecer **"Salvar cópia limpa"** (sem histórico de versões, comentários, autor e miniatura) para enviar a terceiros. |
| SEC-06 | **PDF/DXF/PNG/glTF exportados**: metadados do documento (autor, software, caminho, data de edição) configuráveis, com opção de remover tudo; sem camadas ocultas ou dados residuais não intencionais. Conferir em teste. |
| SEC-07 | Dados sensíveis (tokens de sessão, chave de licença) ficam no **cofre do sistema** (`safeStorage`/DPAPI do Windows), nunca em arquivo texto, `localStorage` ou no projeto. |
| SEC-08 | Cache e arquivos temporários em pasta do app com permissão restrita, **apagados** ao fechar o projeto (cópia de trabalho) e na recuperação concluída. |
| SEC-09 | Sem **bibliotecas de terceiros que enviem dados** (analytics, fontes/CDN, SDKs de anúncios, crash reporters automáticos). Fontes e recursos empacotados localmente. |
| SEC-10 | Colar/importar nunca dispara requisição de rede a partir do conteúdo do arquivo (referências externas de glTF, XREF de DXF, links de PDF são **bloqueados**). |

## B. Aplicativo Electron

| ID | Regra |
|---|---|
| SEC-11 | `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, `webSecurity` ligado, sem `remote`, sem `allowRunningInsecureContent`. |
| SEC-12 | **Content Security Policy** estrita (sem `unsafe-eval`, sem `unsafe-inline` em scripts); app carrega só do pacote local. |
| SEC-13 | **IPC mínimo e tipado**: API exposta no preload com poucas funções explícitas; **todo** payload validado com Zod no processo principal; validar o remetente (frame/URL) de cada mensagem; nunca expor `fs`, `shell` ou `ipcRenderer` crus. |
| SEC-14 | Navegação e novas janelas **negadas** por padrão (`will-navigate`, `setWindowOpenHandler`); `shell.openExternal` só para `https:` em allowlist, nunca com URL vinda de arquivo de projeto. |
| SEC-15 | Pedidos de permissão (câmera, microfone, geolocalização, notificações) **negados**. |
| SEC-16 | **Electron Fuses**: desabilitar `RunAsNode`, `NODE_OPTIONS`, `--inspect` em produção; habilitar validação de integridade do ASAR e carregar app só de ASAR. |
| SEC-17 | Atualizações **assinadas** e baixadas só por HTTPS, com verificação de assinatura e hash antes de instalar. Instalador assinado (certificado de assinatura de código). |
| SEC-18 | Acesso a arquivos **só por diálogos do sistema ou caminhos que o usuário escolheu**; o renderer nunca recebe caminho arbitrário do disco para ler/gravar. Proteger contra *path traversal*. |
| SEC-19 | Manter Electron e Chromium **atualizados**; política de atualização rápida de versão de segurança. |
| SEC-20 | Sem execução dinâmica de código: nada de `eval`, `new Function`, plug-ins de código de terceiros, nem scripts baixados. Expressões de parâmetros usam avaliador próprio seguro. |

## C. Arquivos importados e conteúdo externo

| ID | Regra |
|---|---|
| SEC-21 | Todo parser (DXF, SKP, glTF/OBJ, PDF, imagens) roda em **worker ou processo auxiliar** isolado, com **limites** de tamanho, memória, profundidade de aninhamento e tempo; falha vira erro amigável, nunca trava o app. |
| SEC-22 | Proteção contra **bombas de descompressão/arquivos gigantes** (limite de razão de compressão e de tamanho expandido) e contra **malha/entidades em quantidade absurda**. |
| SEC-23 | Validar estruturas importadas com schema antes de entrarem no modelo; valores numéricos (NaN, Infinity, coordenadas absurdas) rejeitados ou normalizados. |
| SEC-24 | O **arquivo de projeto** também é entrada não confiável (pode vir de terceiros): validado com schema ao abrir, sem executar nada embutido, tamanho de blobs limitado. |
| SEC-25 | **Pacotes de conteúdo** (biblioteca, regras de normas) são **dados**, nunca código; têm **manifesto assinado** e hash verificado antes do uso; licença de cada ativo registrada. No M8 (ADR-062) a biblioteca vai dentro do próprio app: catálogo validado por Zod ao carregar, arquivos servidos só pelo protocolo `app://`, cobertos pela integridade do pacote do app (Fuses); manifesto assinado só quando houver pacote baixado à parte (M6 ou depois). |
| SEC-26 | Processos auxiliares nativos (SDK do SketchUp, se o plano B da ADR-040 for usado) rodam com **privilégios mínimos**, sem rede, comunicando só por canal definido. |

## D. Cadeia de suprimentos e desenvolvimento

| ID | Regra |
|---|---|
| SEC-27 | **Lockfile** versionado e instalação com `--frozen-lockfile`; scripts de instalação de dependências desabilitados por padrão (allowlist explícita). |
| SEC-28 | **Antes de adicionar dependência**: licença, manutenção, tamanho, histórico de segurança; registrar em [05](05-geometry-and-rendering.md). Preferir poucas e maduras. |
| SEC-29 | CI com: auditoria de vulnerabilidades, verificação de licenças, **varredura de segredos** (também no pré-commit), análise estática (CodeQL/Semgrep) e atualização automática de dependências (Renovate/Dependabot) com revisão. |
| SEC-30 | **Nenhum segredo no repositório** (`.env`, chaves, tokens). Variáveis de ambiente fora do Git; se vazar, rotacionar na hora. |
| SEC-31 | Builds de release reproduzíveis no CI, com **SBOM** (lista de componentes) gerado; assinatura feita em ambiente protegido. |
| SEC-32 | Autenticação em 2 fatores nas contas críticas (GitHub, domínio, provedor de pagamento, certificado). |
| SEC-33 | **Modelagem de ameaças** curta (quem ataca, o quê, como) para toda funcionalidade que toca arquivos, IPC, rede ou conteúdo; checklist de segurança em todo PR. |
| SEC-34 | **Revisão de segurança e teste de invasão** antes do lançamento comercial, de preferência por terceiro; política de divulgação responsável (`SECURITY.md` com contato). |

## E. Servidor, contas e pagamento (M6; regras já valem desde o desenho)

| ID | Regra |
|---|---|
| SEC-35 | Autenticação por biblioteca/provedor consolidado, **hash de senha argon2id**, limite de tentativas, recuperação de conta segura, 2FA opcional. Padrão de referência: OWASP ASVS. |
| SEC-36 | **Validar toda entrada** (Zod) em todo endpoint; consultas parametrizadas apenas; CORS restrito; cabeçalhos de segurança; TLS obrigatório; proteção contra CSRF e abuso (limite de taxa). |
| SEC-37 | **Isolamento por conta**: toda consulta checa propriedade do dado; considerar *row-level security* no PostgreSQL; papéis de banco com menor privilégio. |
| SEC-38 | Segredos em cofre/variáveis do ambiente, nunca no código; chaves rotacionáveis. |
| SEC-39 | **Pagamento via provedor** (nenhum dado de cartão no nosso sistema). Webhooks com **assinatura verificada** e idempotência. |
| SEC-40 | Logs do servidor sem dados pessoais desnecessários; **trilha de auditoria** de eventos de conta e licença; backups **criptografados** com **restauração testada**. |
| SEC-41 | **Plano de resposta a incidentes** escrito: contenção, avaliação, comunicação ao titular e à ANPD em prazo curto (a regulamentação atual cita 3 dias úteis) [VERIFICAR]. |

## F. LGPD [PROPOSTO; revisão jurídica obrigatória antes da cobrança]

- **Privacy by design**: ver SEC-01 a SEC-10; a maior proteção é o dado nunca chegar ao servidor.
- **Inventário de dados**: no servidor, apenas conta, e-mail, estado da assinatura e identificador de dispositivo da licença. Finalidade e base legal documentadas para cada um.
- **Direitos do titular**: acesso, correção, exclusão e portabilidade por processo simples e prazo definido.
- **Retenção**: apagar dados da conta após encerramento, respeitando obrigações fiscais.
- **Encarregado (DPO)** e canal de contato; política de privacidade e termos em português, antes de cobrar.
- **Transferência internacional** se hospedar fora do Brasil: avaliar cláusulas e provedor [ABERTO, M6].
- Se a V2 trouxer nuvem ou colaboração (dados de projeto no servidor), **refazer toda a avaliação**, com criptografia, e acesso restrito.
- Os dados de clientes dentro dos projetos são do **usuário** (controlador, em geral); nós só fornecemos o software. Deixar isso claro nos termos.

## G. Criptografia de projeto [HIPÓTESE, V2]

Proteção por senha do arquivo de projeto (criptografia em repouso) é desejável para escritórios com dados de clientes. Não entra no MVP; ao entrar, usar criptografia autenticada e padrões reconhecidos (nada de algoritmo próprio). O formato SQLite ([04](04-bim-data-model.md)) permite adicionar isso depois; avaliar custo e licença de extensões.

## H. Checklist por PR

- [ ] Toca arquivo, IPC, rede ou conteúdo externo? Então: modelagem de ameaça feita, validação por schema, limites, testes com entrada maliciosa.
- [ ] Algum dado do usuário passa a sair do computador? **Se sim, parar e abrir ADR.**
- [ ] Algum log/relatório pode conter conteúdo ou caminho? Redigido?
- [ ] Nova dependência: licença, manutenção e necessidade verificadas?
- [ ] Nenhum segredo, caminho absoluto ou dado real em código, teste ou fixture?
- [ ] Nada de `eval`, HTML não sanitizado (`dangerouslySetInnerHTML`), `shell.openExternal` com entrada externa?
- [ ] Ativo novo embutido: licença CC0, MIT ou própria conferida na fonte, registrada no catálogo e no [05](05-geometry-and-rendering.md); arquivo baixado só pelo pipeline, com MD5 no lock; nada baixado em uso?

## I. Checklist por release

- [ ] Todas as regras SEC-xx revisadas; auditoria de dependências limpa (ou exceção documentada).
- [ ] Electron/Chromium na versão de segurança corrente.
- [ ] Fuses, CSP e flags verificados por teste automatizado.
- [ ] SBOM gerado e arquivado; instalador e atualização assinados; hash publicado.
- [ ] Teste manual: abrir arquivos malformados/maliciosos do corpus; verificar tráfego de rede do app (deve ser nulo exceto atualização/licença, quando existirem).
- [ ] Metadados de exportação conferidos.
