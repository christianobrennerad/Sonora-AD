# Política obrigatória de QA — Sonora AD

## Fluxo
Executar pytest, Playwright e os cenários .feature via Cucumber. Preservar resultados positivos, negativos e ignorados. Toda falha gera uma ocorrência de triagem, não necessariamente um bug confirmado. Diferenciar produto, ambiente, dados, teste e requisito ambíguo. Encaminhar dúvidas de requisitos a Produto sem inventar comportamento esperado.

Após reprodução, cadastrar um único bug por defeito confirmado em docs/bugs/BUG-NNN.md ou GitHub Issues, com ID estável. Vincular todas as ocorrências e execuções afetadas ao mesmo ID; não agrupar apenas por mensagem semelhante. Atualizar índice e mapa de rastreabilidade. Não fechar sem evidência de reteste aprovado. Preservar histórico e registrar regressões.

## Campos obrigatórios
ID; título objetivo; estado; versão/commit; ambiente (SO, navegador, dispositivo, URL sem segredos, rede); precondições; dados de teste; passos numerados; esperado; observado; frequência; impacto; severidade e justificativa; prioridade e justificativa; evidências e links de execução; cenários afetados; causa (ou desconhecida); correção; reteste e responsável. Para API: método, rota, status, requisição/resposta sanitizadas e curl reproduzível quando disponíveis. Para interface: screenshot, trace e vídeo quando disponíveis. Ausência de evidência deve ser explicitada, nunca inventada. Não publicar credenciais, dados pessoais ou mídias privadas.

## Classificação
S1 crítica: AD indisponível, perda de dados ou segurança grave; S2 alta: sincronização incorreta, barreira grave de acessibilidade; S3 média: funcionalidade degradada com alternativa; S4 baixa: cosmético sem impacto funcional.
P0 imediata: bloqueia operação segura; P1 alta: antes da mostra; P2 normal: próxima entrega; P3 baixa: backlog. Justificar separadamente; triagem pendente não recebe classificação fictícia.

## Portabilidade
Nenhum proxy, IP externo, credencial ou caminho pessoal obrigatório. Padrão local sem proxy explícito; configurações opcionais por ambiente, documentadas no README. Usar dados isolados; nunca executar testes que alteram sessão pública. Relatórios de rede devem ser sanitizados.

## Liberação
Não homologar execução com testes obrigatórios falhos, ausentes ou bugs críticos/altos sem resolução. O deploy automático do Render não equivale a gate de qualidade: exigir aprovação da CI antes de integrar mudanças à main. Configurar proteção de branch e/ou deploy condicionado à CI separadamente. Validação assistiva real continua obrigatória.
