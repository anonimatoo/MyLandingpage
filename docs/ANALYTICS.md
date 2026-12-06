# Métricas

A página só envia eventos após o visitante aceitar métricas opcionais. Usa UUIDs aleatórios para estimar sessões de até 30 minutos e visitantes por até 90 dias. A recusa remove os identificadores locais e impede novos envios. O navegador usa `sendBeacon` com fallback para `fetch` com keepalive. A entrega é de melhor esforço. Dados globais permanecem no PostgreSQL. O evento é deduplicado pelo ID. A categoria de dispositivo se baseia na largura da tela. A origem usa o domínio de referência e os valores permitidos de UTM.

Visualização, sessão e visitante são indicadores distintos. O indicador de cliques no WhatsApp por visualização é uma razão de contagens e pode exceder 100% quando uma pessoa clica mais de uma vez. Cliques em WhatsApp e CTA não confirmam conversas, vendas ou contatos identificados. Uma solicitação de orçamento corresponde a uma gravação do formulário em `quote_requests`.

O dashboard usa 7, 30 e 90 dias no fuso de São Paulo. O comparativo usa janelas adjacentes. A comparação do período anterior fica indisponível para a janela de 90 dias. Os grupos e o gráfico diário podem ser exportados em CSV. Agregações sob demanda evitam duplicar os eventos em tabelas de totais.

Execute diariamente `npm run db:retention` em ambiente autorizado. A rotina remove eventos com mais de 90 dias, contadores vencidos e entradas de cache expiradas. Defina o cronograma operacional antes de ativar a coleta em produção.

## Conferência da auditoria

Rotas públicas registram no máximo uma visualização por montagem consentida. Uma navegação para outra página ou um recarregamento pode iniciar outra visualização. A sessão expira após 30 minutos sem eventos; a identidade de visitante dura até 90 dias. Um clique comercial produz um evento `whatsapp` com o elemento `promocao`, `orcamento` ou outro contexto. O painel deriva os totais promocionais e de orçamento desses eventos, inclusive para registros antigos que tenham trilhas auxiliares.

A API reserva uma unidade na janela de limitação e insere o evento em uma instrução PostgreSQL. O UUID é a chave primária. Um UUID já gravado retorna 204 sem acrescentar outra linha ou consumir a janela. Reenvios simultâneos preservam uma linha; uma corrida pode consumir mais de uma unidade na janela. No navegador, `sendBeacon`/fetch têm entrega de melhor esforço; bloqueadores, saída abrupta e falhas de rede podem impedir o envio. O endpoint é público e não constitui prova de identidade ou de compra.

A agregação agrupa por dia local antes de preencher os dias vazios. A comparação do período anterior fica indisponível ao escolher 90 dias, de acordo com a retenção. A interface exibe os totais e até cem grupos por tipo na exportação.

O fluxo navegador → API → driver → PostgreSQL local foi testado com opt-in, recusa, clique, reenvio e CSV. Conferir o mesmo fluxo na Vercel e no Neon real faz parte do checklist em [Implantação](DEPLOYMENT.md).
