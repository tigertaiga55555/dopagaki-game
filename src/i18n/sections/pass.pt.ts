import type { PassDict } from './pass'

export const passPt: PassDict = {
  paywall: {
    campaignBadge: (daysLeft) => `Preço de lançamento · Válido só no primeiro mês (faltam ${daysLeft} dias)`,
    oneTimePriceSuffix: 'pagamento único',
    standardPriceStrike: (standardPriceText) => `Preço normal ${standardPriceText}`,
    campaignDiscountLine: (standardPriceText, discountAmountText) =>
      `Promoção de lançamento: ${discountAmountText} de desconto sobre o preço normal de ${standardPriceText}`,
    notSubscriptionNotice: 'Não é uma assinatura. Pague uma única vez e use para sempre.',
    priceShownAtPurchaseNotice: 'O preço será exibido na sua moeda local na App Store.',
    foundersTitleNotice: 'Compre agora e ganhe para sempre o Title "Dopagaki Original"',
    benefits: [
      {
        title: 'Crie salas de "Batalha com amigos" para até 8 jogadores',
        description:
          'Crie quantas salas privadas quiser para jogar só com seus amigos. Os links de batalha com amigos de uso único deixaram de existir — jogar com amigos agora é uma experiência especial, exclusiva deste modo.',
      },
      { title: 'Amigos entram sempre de graça', description: 'Qualquer amigo pode entrar e jogar em uma sala que você criar, de graça e quantas vezes quiser.' },
      { title: 'HEART ilimitado', description: 'Jogue DOPA RUSH e ENDLESS o quanto quiser, sem se preocupar com o número de tentativas.' },
      { title: 'Sem anúncios', description: 'Os anúncios em banner e intersticiais deixam de aparecer completamente.' },
      { title: 'Histórico completo, para sempre', description: 'Veja todo o seu histórico de Challenge e World Battle, sem limite de registros.' },
      { title: 'Análise detalhada', description: 'Desbloqueie a tela de análise exclusiva do PASS, com seu desempenho médio em World Battle e muito mais.' },
      { title: 'Salvamento na nuvem / sincronização Web-iPhone', description: 'Em breve: compartilhe seus dados entre vários aparelhos.' },
      { title: 'Perfil turbinado', description: 'Sua tela de perfil ganha uma aparência exclusiva do PASS.' },
      { title: 'Mostre vários Titles', description: 'Exiba até 3 Titles favoritos além do que está equipado.' },
      { title: 'Emblema e estilo exclusivos do PASS', description: 'Tenha uma aparência especial, reservada só para quem tem o DOPA PASS.' },
    ],
    purchaseErrorQaFallback: 'Não foi possível concluir a compra (QA)',
    purchaseFailureMessage: (reason) => {
      const suffix = ` (código: ${reason})`
      switch (reason) {
        case 'account_token_unavailable':
          return `Não foi possível preparar a compra. Verifique sua conexão e tente novamente${suffix}`
        case 'native_purchase_failed':
          return `A compra falhou. Tente novamente${suffix}`
        case 'sign_in_required':
          return `Para confirmar uma compra anterior é preciso entrar na conta. Faça login na tela de Perfil e depois tente "Restaurar compras" abaixo${suffix}`
        case 'network_error':
        case 'apple_lookup_failed':
        case 'not_configured':
        case 'identity_deleted':
        case 'token_mismatch':
          return `Ocorreu um erro de rede ao confirmar sua compra. Aguarde um pouco e tente "Restaurar compras" abaixo${suffix}`
        case 'sandbox_not_allowed':
          return `Esta compra foi identificada como uma compra do ambiente Apple Sandbox e não pôde ser confirmada com a configuração atual. É necessária uma verificação de configuração pela equipe de desenvolvimento${suffix}`
        case 'internal_error':
          return `Ocorreu um problema no servidor ao confirmar sua compra. É necessária uma verificação de configuração pela equipe de desenvolvimento. Aguarde um pouco e tente também "Restaurar compras" abaixo${suffix}`
        default:
          return `Não foi possível concluir a compra. Aguarde um pouco e tente "Restaurar compras"${suffix}`
      }
    },
    restoreFailureMessage: (reason) => `Falha ao restaurar. Tente novamente (código: ${reason})`,
    restoreSuccess: 'Sua compra foi restaurada',
    restoreNotFound: 'Nenhuma compra restaurável foi encontrada',
    purchaseButtonBusy: 'Processando…',
    purchaseButtonReal: (priceText) => `Comprar por ${priceText}`,
    purchaseButtonQa: (priceText) => `Comprar por ${priceText} (QA)`,
    restoreButtonLabel: 'Restaurar compras',
    qaPurchaseNotice: '* Esta é uma compra de teste (QA) apenas para o Preview. Nenhum pagamento real será feito (o app iOS usa pagamentos reais da App Store).',
    iosOnlyNotice: 'Por enquanto, o DOPA PASS só pode ser comprado pelo app iOS',
    openAppStoreButton: 'Abrir o Dopagaki na App Store',
  },
  analytics: {
    screenTitle: 'Análise do DOPA PASS',
    scopeNotice: '* Por enquanto, só os dados de World Battle são contabilizados',
    battleRecordHeading: 'Histórico em World Battle',
    wins: 'Vitórias',
    losses: 'Derrotas',
    draws: 'Empates',
    currentStreak: 'Sequência atual',
    maxStreak: 'Melhor sequência',
    avgPerformanceHeading: (sampleSize) => `Desempenho médio (últimas ${sampleSize} partidas)`,
    avgFinalDopaPercent: 'Média DOPA% final',
    avgBaseDopaPercent: 'Média DOPA% base',
    avgAccuracy: 'Precisão média',
    avgMaxCombo: 'Média de COMBO máximo',
    avgReactionSpeed: 'Velocidade média de reação',
    decidedByHeading: 'Vitórias por tipo de decisão',
    decidedByLabels: {
      finalDopaPercent: 'DOPA% final',
      baseDopaPercent: 'DOPA% base',
      accuracy: 'Precisão',
      maxCombo: 'COMBO máximo',
      medianCorrectReactionMs: 'Velocidade de reação',
      exactTie: 'Empate exato (DRAW)',
    },
    winsCountLine: (value) => `${value} vitória${value === 1 ? '' : 's'}`,
    noRecordsYet: 'Ainda não há registros de World Battle para analisar',
    upcomingDataHeading: 'Em breve (ainda não registrado)',
    upcomingDataBody: 'O histórico partida a partida de DOPA RUSH/ENDLESS e o histórico por adversário de World Battle ainda não são registrados.',
  },
}
