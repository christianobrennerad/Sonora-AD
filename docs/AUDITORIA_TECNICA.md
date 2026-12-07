# Auditoria técnica — Sonora AD

Data: 07/12/2026. Base de produção revisada: 742fb714. Auditoria de código, documentação, CI e deploy; não é teste de invasão ou certificação WCAG.

## Evidências
- [CI aprovada](https://github.com/christianobrennerad/Sonora-AD/actions/runs/47866879968): 30 pytest, 11 Playwright, 12 cenários BDD (60 passos). O teste de MARIAS usa MP3 sintético e cinco contextos Chromium, não cinco dispositivos físicos.
- [Código do painel](../private/admin.html), [frontend](../web/app.js), [API](../server.py), [persistência](../persistent_catalog.py).
- [Deploy Render](https://dashboard.render.com/web/srv-dc8fd5mi0phs73cgrul0): versão 742fb714 confirmada live na auditoria anterior; plano gratuito.
- [Política QA](POLITICA_QA.md), [histórico de correções](REGISTRO_DE_CORRECOES.md).

## Matriz de riscos e melhorias
| Área | Evidência e limitação | Prioridade proposta | Critério de aceite |
|---|---|---|---|
| Sincronização | WebSocket + contingência HTTP, reconexão testada; operador sincroniza projeção externa manualmente | P1 | ensaio com telão, celulares reais e medição de desvio |
| Voz Iris | Web Speech API e modo local/generativo; testes usam voz simulada | P1 | audição real em iOS/Android e prioridade da AD comprovadas |
| Acessibilidade | axe, teclado e reflow; não comprovam toda WCAG 2.2 AA | P1 | avaliação com pessoa cega e VoiceOver/TalkBack/NVDA |
| Persistência | Supabase opcional, áudio versionado e catálogo; configuração/recuperação em produção não verificada | P0 antes da mostra | backup e restauração isolada de catálogo, MP3 e registros |
| Hospedagem | Render gratuito, instância única, risco de suspensão | P1 | ensaio após inatividade, plano de contingência e rede alternativa |
| Administração | ações agrupadas por curta; painel extenso; cadastro pode ficar incompleto se upload falhar | P1 | teste de recuperação de cadastro e estudo de usabilidade |
| Segurança | sessão HttpOnly/SameSite, hash PBKDF2, proteção de operações; não houve pentest | P1 | revisão de limites, tentativas de login, controle de acesso e segredos |
| Capacidade | cinco contextos Chromium testados; sessão em memória e instância única | P2 | carga representativa do evento e monitoramento |
| Avaliações | agregadas e anônimas; acumuladas entre mostras | P2 | separação por evento ou procedimento de exportação |
| QA | relatórios e evidências existentes; nova triagem automática em PR | P1 | testes de falha simulada, mapeamento de bugs e gate antes do deploy |
| Portabilidade | Playwright usa loopback; diretório temporário fixo Unix e token de teste | P2 | execução limpa em Linux e Windows com diretório temporário portátil |
| Conteúdo | duração derivada do áudio; sinopses e créditos editáveis | P0 antes da mostra | conferir cada faixa real e ficha com fonte autorizada |

Prioridade indica risco/urgência de validação, não severidade de bug confirmado. Nenhum defeito deve ser fechado sem reteste.

## Avaliação final
MVP funcional com bom nível de automação e propósito social. Ainda não homologado para operação comercial nem certificado em acessibilidade. Antes de evento, verificar catálogo, backup, QR em dados móveis, sincronização e experiência assistiva real. Evitar mudanças de produção durante a sessão.
