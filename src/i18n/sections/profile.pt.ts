import type { ProfileDict } from './profile'

export const profilePt: ProfileDict = {
  noTitleEquipped: 'Nenhum título equipado',
  cancelButton: 'Cancelar',
  iconCategoryLabels: {
    neon: 'Neon',
    face: 'Rostos',
    animal: 'Animais',
    game: 'Jogo',
    fx: 'Efeitos',
  },

  stats: {
    heading: 'Estatísticas do jogador',
    maxDopaPercent: 'Melhor DOPA%',
    endlessBeginnerBest: 'Endless Iniciante MÁX.',
    endlessIntermediateBest: 'Endless Intermediário MÁX.',
    endlessAdvancedBest: 'Endless Avançado MÁX.',
    achievementCount: 'Conquistas desbloqueadas',
    worldBattleWins: 'Vitórias totais na Batalha Mundial',
    worldBattleWinsCount: (count) => (count === 1 ? `${count} vitória` : `${count} vitórias`),
    worldBattleMaxStreak: 'Melhor sequência na Batalha Mundial',
    worldBattleMaxStreakCount: (count) => (count === 1 ? `Sequência de ${count} vitória` : `Sequência de ${count} vitórias`),
  },

  screen: {
    equipPassTitleButton: 'Equipar título exclusivo do PASS',
    subSlotLabel1: 'Secundário 1',
    subSlotLabel2: 'Secundário 2',
    editProfileButton: 'Editar perfil',
    accountLinkButton: 'Vincular conta',
    passAnalyticsButton: 'Análise detalhada do DOPA PASS',
    passPaywallButton: 'Saiba mais sobre o DOPA PASS',
    sentChallengesButton: 'Challenges criados',
    participatedChallengesButton: 'Challenges em que participei',
    termsLink: 'Termos de uso',
    privacyLink: 'Política de privacidade',
    supportLink: 'Contato',
  },

  edit: {
    heading: 'Editar perfil',
    nicknameLabel: 'Apelido',
    nicknamePlaceholder: 'Apelido',
    chooseIconLabel: 'Escolher um ícone',
    saveButton: 'Salvar',
  },

  country: {
    label: 'País / Região',
    notSet: 'Não definido',
    pickerTitle: 'Selecionar país ou região',
    searchPlaceholder: 'Buscar por nome do país ou região',
    noResults: 'Nenhum país ou região correspondente encontrado',
    clearOption: 'Deixar sem definir',
  },

  friendProfile: {
    loading: 'Carregando…',
    loadFailed: 'Não foi possível carregar este perfil',
    friendBadge: '✓ Amigo',
    requestSentBadge: 'Solicitação enviada',
    incomingRequestBadge: 'Enviou um pedido de amizade',
    sendRequestButton: '+ Adicionar amigo',
    lastUpdatedLabel: (dateText) => `Última atualização: ${dateText}`,
    removeFriendButton: 'Remover amigo',
    removedMessage: 'Amigo removido',
  },

  account: {
    heading: 'Conta',
    linkedProvidersHeading: 'Métodos de login vinculados',
    linkedStatusFallback: 'Vinculado',
    guestExplanation:
      'Você está jogando como visitante. Faça login para manter seus dados ao trocar de aparelho (como visitante, você continua tendo acesso a todos os recursos).',
    signInComingSoon: 'O login estará disponível em breve',
    signInFailedWithProvider: (providerLabel) => `Falha ao entrar com ${providerLabel}. Tente novamente.`,
    signInFailedGeneric: 'Falha ao entrar. Tente novamente.',
    deletionCompleteMessage: 'Exclusão concluída. Voltando para a tela inicial.',
    deletionFailedMessage: 'Falha ao excluir. Verifique sua conexão e tente novamente.',
    linkedMessage: (providerLabel) => `Sua conta do ${providerLabel} foi vinculada.`,
    alreadyLinkedElsewhereMessage: 'Esta conta já está vinculada a outro jogador.',
    linkFailedMessage: 'Falha ao vincular. Tente novamente.',
    signedInMessage: (providerLabel) => `Login realizado com ${providerLabel}.`,
    dataDeletionHeading: 'Exclusão de dados',
    deleteDeviceButton: 'Excluir dados deste aparelho',
    deleteAccountButton: 'Excluir conta permanentemente',
    deleteAccountConfirmTitle: 'Excluir sua conta permanentemente?',
    deleteAccountConfirmBody:
      'O histórico de partidas, conquistas, Hearts, amizades e vínculos de compra de todos os aparelhos vinculados serão excluídos do servidor e deste aparelho, e este aparelho terá a sessão encerrada. Essa ação não pode ser desfeita. (Obs.: os registros de compra da Apple/Google não podem ser excluídos, de acordo com os termos deles. Direitos como o DOPA PASS serão perdidos.)',
    deleteDeviceConfirmTitle: 'Excluir os dados deste aparelho?',
    deleteDeviceConfirmBody:
      'O histórico de partidas, as conquistas, os Hearts e as amizades deste aparelho serão excluídos do servidor e deste aparelho. Isso não afeta outros aparelhos nem a conta em si. Essa ação não pode ser desfeita.',
  },

  deletionModal: {
    confirmButton: 'Excluir',
    deletingButton: 'Excluindo…',
  },

  removeFriendModal: {
    confirmTitle: (nickname) => `Remover ${nickname} dos seus amigos?`,
    confirmButton: 'Remover',
  },
}
