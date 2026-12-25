import { defineLocale, type LocalizedMessages } from '@umstack/core/i18n'

/** App-supplied French (fr) locale pack for the playground. Not checked by a native speaker. */
export const frMessages: LocalizedMessages = {
  // Alert
  'alert.dismiss': 'Fermer',

  // Autocomplete & MultiAutocomplete
  'autocomplete.suggestions': 'Suggestions',
  'autocomplete.loading': 'Chargement des suggestions…',
  'autocomplete.empty': 'Aucun résultat',
  'autocomplete.results': {
    one: '{count} suggestion disponible.',
    other: '{count} suggestions disponibles.',
  },
  'autocomplete.selectedValues': 'Valeurs sélectionnées pour {label}',
  'autocomplete.removeItem': 'Retirer {label}',
  'autocomplete.clearSelection': 'Effacer la sélection',
  'autocomplete.clearInput': 'Effacer la saisie',
  'autocomplete.showSuggestions': 'Afficher les suggestions',
  'autocomplete.toggleSuggestions': 'Afficher ou masquer les suggestions',
  'autocomplete.requiredMultiple': 'Sélectionnez au moins une option.',
  'autocomplete.requiredSingle': 'Sélectionnez une option.',
  'autocomplete.chooseFromList': 'Choisissez une option dans la liste.',

  // Avatar & AvatarGroup
  'avatar.default': 'Avatar',
  'avatar.group': 'Avatars',
  'avatar.moreUsers': {
    one: '{count} autre utilisateur',
    other: '{count} autres utilisateurs',
  },

  // Banner
  'banner.region': 'Annonce',
  'banner.dismiss': 'Fermer',

  // Breadcrumbs
  'breadcrumbs.label': 'Fil d’Ariane',

  // Calendar
  'calendar.label': 'Calendrier',
  'calendar.previousMonth': 'Mois précédent',
  'calendar.nextMonth': 'Mois suivant',
  'calendar.month': 'Mois',
  'calendar.year': 'Année',

  // Carousel
  'carousel.carousel': 'carrousel',
  'carousel.slide': 'diapositive',
  'carousel.viewport': 'Diapositives',
  'carousel.previous': 'Diapositive précédente',
  'carousel.next': 'Diapositive suivante',
  'carousel.start': 'Démarrer le défilement',
  'carousel.stop': 'Arrêter le défilement',
  'carousel.indicators': 'Choisir la diapositive à afficher',
  'carousel.positionSingle': '{first} sur {count}',
  'carousel.positionRange': '{first} à {last} sur {count}',

  // Charts
  'chart.dataTable': 'Tableau de données',
  'chart.empty': 'Aucune donnée à afficher',
  'chart.missing': 'Aucune donnée',
  'chart.category': 'Catégorie',
  'chart.value': 'Valeur',
  'chart.share': 'Part',
  'chart.total': 'Total',
  'chart.explore': 'Explorer les valeurs',
  'chart.date': 'Date',
  'chart.previousPeriod': 'Période précédente',
  'chart.change': 'Variation',
  'chart.primaryAxis': 'Axe principal',
  'chart.secondaryAxis': 'Axe secondaire',
  'chart.compareTitle': '{current} par rapport à {previous}',
  'chart.valuesRange': ', valeurs de {min} à {max}',
  'chart.withoutData': ', {count} sans données',
  'chart.summarySparkline': 'Tendance de {points}{gaps}',
  'chart.summarySparklineRange': 'Tendance de {points} de {min} à {max}, première {first}, dernière {last}{gaps}',
  'chart.summaryHeatmap': 'Carte de chaleur avec {rows} et {columns}{values}{gaps}',
  'chart.summaryCalendar': 'Carte de chaleur calendaire{values}{gaps}',
  'chart.summaryCalendarRange': 'Carte de chaleur calendaire du {first} au {last}{values}{gaps}',
  'chart.summaryDonut': 'Graphique en anneau avec {items}',
  'chart.summaryDonutTotal': 'Graphique en anneau avec {items}, total {total}',
  'chart.summaryLine': 'Graphique en courbes avec {series} et {categories}{values}',
  'chart.summaryBar': 'Graphique à barres avec {series} et {categories}{values}',
  'chart.unitValue': { one: '{count} valeur', other: '{count} valeurs' },
  'chart.unitRow': { one: '{count} ligne', other: '{count} lignes' },
  'chart.unitColumn': { one: '{count} colonne', other: '{count} colonnes' },
  'chart.unitCell': { one: '{count} cellule', other: '{count} cellules' },
  'chart.unitDay': { one: '{count} jour', other: '{count} jours' },
  'chart.unitItem': { one: '{count} élément', other: '{count} éléments' },
  'chart.unitSeries': { one: '{count} série', other: '{count} séries' },
  'chart.unitCategory': { one: '{count} catégorie', other: '{count} catégories' },

  // ChatMessage & ChatMessageList
  'chat.sending': 'Envoi en cours',
  'chat.sent': 'Envoyé',
  'chat.delivered': 'Distribué',
  'chat.read': 'Lu',
  'chat.streaming': 'Rédaction en cours',
  'chat.failed': 'Échec',
  'chat.sources': 'Sources',
  'chat.actions': 'Actions du message',
  'chat.newTab': 's’ouvre dans un nouvel onglet',
  'chat.messages': 'Messages',
  'chat.latest': 'Aller aux plus récents',
  'chat.newMessages': { one: '{count} nouveau message', other: '{count} nouveaux messages' },
  'chat.loadOlder': 'Charger les messages plus anciens',
  'chat.loadingOlder': 'Chargement des messages plus anciens',
  'chat.olderLoaded': { one: '{count} ancien message chargé', other: '{count} anciens messages chargés' },
  'chat.writing': '{author} est en train d’écrire',

  // CheckboxGroup
  'checkboxGroup.invalid': 'Sélection invalide.',
  'checkboxGroup.required': 'Sélectionnez au moins une option.',

  // Chip
  'chip.close': 'Fermer',

  // ColorPicker
  'colorPicker.field': 'Couleur',
  'colorPicker.picker': 'Choisir une couleur',
  'colorPicker.opacity': 'Opacité',
  'colorPicker.swatches': 'Nuancier',
  'colorPicker.empty': 'Aucune couleur',
  'colorPicker.invalid': 'Saisissez une couleur telle que #006fee.',
  'colorPicker.opaque': 'Saisissez une couleur sans transparence.',
  'colorPicker.required': 'Choisissez une couleur.',

  // CommandPalette
  'commandPalette.label': 'Palette de commandes',
  'commandPalette.placeholder': 'Rechercher des commandes…',
  'commandPalette.close': 'Fermer',
  'commandPalette.loading': 'Chargement des commandes…',
  'commandPalette.empty': 'Aucune commande trouvée',
  'commandPalette.results': { one: '{count} commande disponible.', other: '{count} commandes disponibles.' },

  // CopyButton
  'copyButton.copy': 'Copier',
  'copyButton.copying': 'Copie…',
  'copyButton.copied': 'Copié',
  'copyButton.error': 'Échec de la copie',
  'copyButton.clipboardUnavailable': 'L’accès au presse-papiers n’est pas disponible',

  // Date, DateInput & DatePicker
  'date.required': 'Veuillez sélectionner une date.',
  'date.invalid': 'Saisissez une date valide.',
  'date.min': 'La date doit être égale ou postérieure au {min}.',
  'date.max': 'La date doit être égale ou antérieure au {max}.',
  'date.unavailable': 'Cette date n’est pas disponible.',
  'date.incomplete': 'Complétez la date.',
  'date.empty': 'Vide',
  'date.field': 'Date',
  'date.clear': 'Effacer la date',
  'date.openCalendar': 'Ouvrir le calendrier',
  'date.closeCalendar': 'Fermer le calendrier',
  'date.chooseDate': 'Choisir une date',
  'date.calendarWithLabel': 'Calendrier {label}',

  // Dialog (Modal, Drawer, AlertDialog)
  'dialog.close': 'Fermer',

  // DiffViewer
  'diffViewer.before': 'Avant',
  'diffViewer.after': 'Après',
  'diffViewer.line': 'Ligne',
  'diffViewer.text': 'Texte comparé',
  'diffViewer.removedLine': 'Ligne supprimée :',
  'diffViewer.addedLine': 'Ligne ajoutée :',
  'diffViewer.emptyLine': 'vide',
  'diffViewer.spaces': { one: '{count} espace', other: '{count} espaces' },
  'diffViewer.removedStart': 'supprimé :',
  'diffViewer.removedEnd': 'fin du texte supprimé',
  'diffViewer.addedStart': 'ajouté :',
  'diffViewer.addedEnd': 'fin du texte ajouté',
  'diffViewer.previous': 'Modification précédente',
  'diffViewer.next': 'Modification suivante',
  'diffViewer.view': 'Affichage',
  'diffViewer.split': 'Côte à côte',
  'diffViewer.unified': 'Une colonne',
  'diffViewer.comparing': 'Comparaison…',
  'diffViewer.same': 'Les textes sont identiques.',
  'diffViewer.summary': '{changes} : {removed} en moins, {added} en plus',
  'diffViewer.changes': { one: '{count} modification', other: '{count} modifications' },
  'diffViewer.lines': { one: '{count} ligne', other: '{count} lignes' },
  'diffViewer.position': 'Modification {change} sur {changes}',
  'diffViewer.showUnchanged': { one: 'Afficher {count} ligne inchangée', other: 'Afficher {count} lignes inchangées' },
  'diffViewer.hideUnchanged': { one: 'Masquer {count} ligne inchangée', other: 'Masquer {count} lignes inchangées' },
  'diffViewer.previousPart': 'Partie précédente',
  'diffViewer.nextPart': 'Partie suivante',
  'diffViewer.part': 'Partie {part} sur {parts}',
  'diffViewer.tooLong': 'Ces textes sont trop longs pour être comparés ici. La limite est de {limit} caractères par texte.',

  // FileViewer
  'fileViewer.viewer': 'Visionneuse de fichiers',
  'fileViewer.file': 'Fichier',
  'fileViewer.tools': 'Outils de fichier',
  'fileViewer.previous': 'Fichier précédent',
  'fileViewer.next': 'Fichier suivant',
  'fileViewer.zoomIn': 'Zoom avant',
  'fileViewer.zoomOut': 'Zoom arrière',
  'fileViewer.zoomReset': 'Réinitialiser le zoom',
  'fileViewer.rotate': 'Pivoter',
  'fileViewer.download': 'Télécharger',
  'fileViewer.retry': 'Réessayer',
  'fileViewer.loading': 'Chargement…',
  'fileViewer.error': 'Impossible de charger ce fichier.',
  'fileViewer.unsupported': 'Ce type de fichier ne peut pas être affiché ici. Téléchargez-le pour l’ouvrir dans une autre application.',
  'fileViewer.noPdfViewer': 'Ce navigateur ne peut pas afficher les fichiers PDF ici. Téléchargez le fichier pour l’ouvrir.',
  'fileViewer.empty': 'Aucun fichier à afficher.',
  'fileViewer.truncated': 'Seul le début de ce fichier est affiché. Téléchargez-le pour lire la suite.',
  'fileViewer.downloading': 'Préparation du téléchargement…',
  'fileViewer.downloaded': 'Téléchargement démarré.',
  'fileViewer.downloadFailed': 'Le téléchargement a échoué. Sélectionnez à nouveau Télécharger pour ouvrir le fichier dans un nouvel onglet.',
  'fileViewer.position': '{index} sur {count}',
  'fileViewer.rotated': 'Pivoté de {degrees}°',

  // Input
  'input.clear': 'Effacer la saisie',
  'input.showPassword': 'Afficher le mot de passe',
  'input.hidePassword': 'Masquer le mot de passe',

  // InputMask
  'inputMask.incomplete': 'Renseignez tous les caractères.',

  // InputOTP
  'inputOtp.label': 'Code à usage unique',
  'inputOtp.digit': 'Chiffre {index} sur {length}',

  // Kanban
  'kanban.instructions': 'Appuyez sur Espace ou Entrée pour saisir la carte, sur les touches fléchées pour choisir un emplacement, sur Espace ou Entrée pour la déposer et sur Échap pour annuler. Les touches fléchées seules déplacent le focus vers les autres cartes.',
  'kanban.move': 'Déplacer {card}',
  'kanban.moveTo': 'Déplacer {card} vers…',
  'kanban.moveUp': 'Monter',
  'kanban.moveDown': 'Descendre',
  'kanban.toColumn': 'Déplacer vers {column}',
  'kanban.full': 'Complet',
  'kanban.empty': 'Aucune carte',
  'kanban.cards': { one: '{count} carte', other: '{count} cartes' },
  'kanban.cardsWithLimit': '{cards}, limite {limit}',
  'kanban.lifted': '{card} saisie. {column}, position {position} sur {count}.',
  'kanban.over': '{column}, position {position} sur {count}.',
  'kanban.columnFull': '{column} est pleine.',
  'kanban.cancelled': 'Déplacement annulé. {card} reste dans {column}.',
  'kanban.moving': 'Déplacement de {card} vers {column}…',
  'kanban.moved': '{card} déplacée vers {column}, position {position} sur {count}.',
  'kanban.returned': '{card} n’a pas été déplacée. Elle est de retour dans {column}.',
  'kanban.fixed': '{card} ne peut pas être déplacée.',

  // Kbd
  'kbd.command': 'Commande',
  'kbd.shift': 'Maj',
  'kbd.ctrl': 'Contrôle',
  'kbd.option': 'Option',
  'kbd.enter': 'Entrée',
  'kbd.delete': 'Supprimer',
  'kbd.escape': 'Échap',
  'kbd.tab': 'Tabulation',
  'kbd.capslock': 'Verr. maj',
  'kbd.up': 'Haut',
  'kbd.right': 'Droite',
  'kbd.down': 'Bas',
  'kbd.left': 'Gauche',
  'kbd.pageup': 'Page précédente',
  'kbd.pagedown': 'Page suivante',
  'kbd.home': 'Début',
  'kbd.end': 'Fin',
  'kbd.help': 'Aide',
  'kbd.space': 'Espace',

  // MoneyField
  'moneyField.field': 'Montant',
  'moneyField.currency': 'Devise',
  'moneyField.increase': 'Augmenter le montant',
  'moneyField.decrease': 'Diminuer le montant',
  'moneyField.required': 'Saisissez un montant.',
  'moneyField.invalid': 'Saisissez un montant tel que {example}.',
  'moneyField.decimals': 'Saisissez au maximum {digits} décimales pour {currency}.',
  'moneyField.whole': 'Saisissez un montant entier pour {currency}.',
  'moneyField.otherCurrency': 'Saisissez un montant en {currencies}.',
  'moneyField.negative': 'Saisissez un montant supérieur ou égal à zéro.',
  'moneyField.min': 'Saisissez {min} ou plus.',
  'moneyField.max': 'Saisissez {max} ou moins.',

  // Navbar
  'navbar.toggleNavigation': 'Afficher ou masquer la navigation',

  // NaturalDateInput
  'naturalDate.field': 'Date',
  'naturalDate.accept': 'Accepter',
  'naturalDate.clear': 'Effacer la date',
  'naturalDate.interpreted': 'Interprété comme {formatted}',
  'naturalDate.hint': 'Appuyez sur Entrée ou sur Accepter pour confirmer',
  'naturalDate.accepted': 'Date définie sur {formatted}',
  'naturalDate.cleared': 'Date effacée',
  'naturalDate.required': 'Veuillez saisir une date.',
  'naturalDate.invalid': 'Impossible de comprendre cette date. Essayez « tomorrow », « 15 Jan » ou « 2026-01-15 ».',
  'naturalDate.beforeMin': 'La date doit être égale ou postérieure au {min}.',
  'naturalDate.afterMax': 'La date doit être égale ou antérieure au {max}.',
  'naturalDate.unavailable': 'Cette date n’est pas disponible.',
  'naturalDate.unaccepted': 'Appuyez sur Entrée ou sur Accepter pour confirmer la date interprétée.',

  // NumberInput
  'numberInput.increase': 'Augmenter la valeur',
  'numberInput.decrease': 'Diminuer la valeur',

  // Pagination
  'pagination.label': 'Pagination',
  'pagination.previous': 'Page précédente',
  'pagination.next': 'Page suivante',
  'pagination.page': 'Page {page}',
  'pagination.jumpBackward': 'Reculer de plusieurs pages',
  'pagination.jumpForward': 'Avancer de plusieurs pages',

  // PhoneField
  'phoneField.field': 'Numéro de téléphone',
  'phoneField.country': 'Pays',
  'phoneField.noCountry': 'non sélectionné',
  'phoneField.search': 'Rechercher un pays',
  'phoneField.empty': 'Aucun pays trouvé.',
  'phoneField.results': { one: '{count} pays disponible.', other: '{count} pays disponibles.' },
  'phoneField.required': 'Saisissez un numéro de téléphone.',
  'phoneField.countryRequired': 'Choisissez un pays.',
  'phoneField.unknownCountry': 'Commencez par un indicatif pays, par exemple +33.',
  'phoneField.unavailable': 'Les numéros de ce pays ne sont pas acceptés.',
  'phoneField.tooShort': 'Ce numéro est trop court.',
  'phoneField.tooLong': 'Ce numéro est trop long.',

  // ProductTour & FeatureHint
  'productTour.progress': 'Étape {current} sur {total}',
  'productTour.previous': 'Précédent',
  'productTour.next': 'Suivant',
  'productTour.done': 'Terminer',
  'productTour.skip': 'Ignorer la visite',
  'productTour.gotIt': 'Compris',

  // ProgressCircle
  'progressCircle.label': 'Progression',

  // SearchInput
  'searchInput.placeholder': 'Rechercher…',
  'searchInput.label': 'Rechercher',
  'searchInput.clear': 'Effacer {label}',
  'searchInput.clearDefault': 'Effacer la recherche',

  // Select
  'select.clear': 'Effacer la sélection',

  // SidebarNav
  'sidebarNav.label': 'Navigation',

  // SignaturePad
  'signaturePad.field': 'Signature',
  'signaturePad.hint': 'Signez ici',
  'signaturePad.type': 'Ou saisissez votre nom',
  'signaturePad.undo': 'Annuler',
  'signaturePad.clear': 'Effacer',
  'signaturePad.empty': 'Aucune signature',
  'signaturePad.drawn': 'Signature dessinée',
  'signaturePad.typed': 'Signature saisie',
  'signaturePad.required': 'Dessinez votre signature ou saisissez votre nom.',

  // Snippet
  'snippet.copy': 'Copier dans le presse-papiers',

  // Spinner
  'spinner.label': 'Chargement',

  // Stat
  'stat.increasing': 'En hausse : ',
  'stat.decreasing': 'En baisse : ',
  'stat.unchanged': 'Inchangé : ',

  // Stepper
  'stepper.label': 'Progression',
  'stepper.step': 'Étape {step}',
  'stepper.stepWithTitle': 'Étape {step} : {title}',

  // Textarea
  'textarea.clear': 'Effacer la zone de texte',

  // Timeline
  'timeline.label': 'Chronologie',

  // Toast
  'toast.notifications': 'Notifications',
  'toast.dismiss': 'Fermer',

  // TransferList
  'transferList.field': 'Liste de transfert',
  'transferList.available': 'Disponibles',
  'transferList.chosen': 'Sélectionnés',
  'transferList.search': 'Rechercher',
  'transferList.selectAll': 'Tout sélectionner',
  'transferList.selectShown': 'Sélectionner tous les éléments affichés',
  'transferList.moveUp': 'Monter',
  'transferList.moveDown': 'Descendre',
  'transferList.empty': 'Aucun élément',
  'transferList.noResults': 'Aucun résultat',
  'transferList.required': 'Choisissez au moins un élément.',
  'transferList.move': 'Déplacer la sélection vers {destination}',
  'transferList.items': { one: '{count} élément', other: '{count} éléments' },
  'transferList.selectedCount': '{selected} sur {total} sélectionnés',
  'transferList.selectedCountHidden': '{selected} sur {total} sélectionnés, {hidden} masqués',
  'transferList.results': { one: '{count} résultat', other: '{count} résultats' },
  'transferList.moved': '{item} déplacé vers {destination}.',
  'transferList.reordered': '{item} déplacé en position {position} sur {total}.',

  // TreeView
  'tree.empty': 'Aucun élément',
  'tree.loading': 'Chargement…',
  'tree.loaded': 'Chargé',
  'tree.loadError': 'Impossible de charger les éléments. Réessayer',

  // TreeSelect
  'treeSelect.field': 'Éléments',
  'treeSelect.placeholder': 'Choisir…',
  'treeSelect.search': 'Rechercher',
  'treeSelect.clear': 'Effacer la sélection',
  'treeSelect.matches': { one: '{count} résultat', other: '{count} résultats' },
  'treeSelect.noMatches': 'Aucun résultat',
  'treeSelect.empty': 'Aucun élément',
  'treeSelect.loading': 'Chargement…',
  'treeSelect.loaded': 'Chargé',
  'treeSelect.loadError': 'Impossible de charger les éléments. Réessayer',
  'treeSelect.required': 'Choisissez un élément.',

  // Audio and video players
  'mediaPlayer.play': 'Lire',
  'mediaPlayer.pause': 'Mettre en pause',
  'mediaPlayer.mute': 'Couper le son',
  'mediaPlayer.unmute': 'Rétablir le son',
  'mediaPlayer.volume': 'Volume',
  'mediaPlayer.speed': 'Vitesse de lecture',
  'mediaPlayer.timeDisplay': '{current} sur {total}',
  'mediaPlayer.loading': 'Chargement…',
  'mediaPlayer.playBlocked': 'Le navigateur n’a pas lancé la lecture. Appuyez de nouveau sur « Lire ».',
  'audioPlayer.player': 'Lecteur audio',
  'audioPlayer.seek': 'Position dans l’enregistrement',
  'audioPlayer.skipBack': {
    one: 'Reculer de {count} seconde',
    other: 'Reculer de {count} secondes',
  },
  'audioPlayer.skipForward': {
    one: 'Avancer de {count} seconde',
    other: 'Avancer de {count} secondes',
  },
  'audioPlayer.markers': 'Repères temporels',
  'audioPlayer.markerAt': '{label} à {time}',
  'audioPlayer.jumpedToMarker': 'Passage à « {label} » à {time}',
  'audioPlayer.loadError': 'Impossible de lire ce fichier audio.',
  'videoPlayer.player': 'Lecteur vidéo',
  'videoPlayer.seek': 'Position dans la vidéo',
  'videoPlayer.captions': 'Sous-titres',
  'videoPlayer.captionsOff': 'Sous-titres désactivés',
  'videoPlayer.captionTrack': 'Langue des sous-titres',
  'videoPlayer.trackSelected': 'Sous-titres : {label}',
  'videoPlayer.fullscreen': 'Passer en plein écran',
  'videoPlayer.exitFullscreen': 'Quitter le plein écran',
  'videoPlayer.pictureInPicture': 'Activer l’image dans l’image',
  'videoPlayer.exitPictureInPicture': 'Quitter l’image dans l’image',
  'videoPlayer.transcript': 'Transcription',
  'videoPlayer.loadError': 'Impossible de lire cette vidéo.',

  // Image comparison
  'imageCompare.label': 'Comparaison d’images',
  'imageCompare.before': 'Avant',
  'imageCompare.after': 'Après',
  'imageCompare.slider': 'Limite entre « {before} » et « {after} »',
  'imageCompare.valueText': '{before} : {beforePercent} %, {after} : {afterPercent} %',

  // Image gallery
  'imageGallery.gallery': 'Galerie d’images',
  'imageGallery.fullscreen': 'Visionneuse d’images en plein écran',
  'imageGallery.openImage': 'Ouvrir l’image {index} sur {total}',
  'imageGallery.openNamedImage': 'Ouvrir « {alt} » ({index} sur {total})',
  'imageGallery.close': 'Fermer le plein écran',
  'imageGallery.previous': 'Image précédente',
  'imageGallery.next': 'Image suivante',
  'imageGallery.zoomIn': 'Agrandir',
  'imageGallery.zoomOut': 'Réduire',
  'imageGallery.resetZoom': 'Réinitialiser le zoom',
  'imageGallery.zoomLevel': 'Zoom {percent} %',
  'imageGallery.imageOf': 'Image {index} sur {total}',
  'imageGallery.namedImageOf': 'Image {index} sur {total} : {alt}',
  'imageGallery.thumbnails': 'Miniatures de la galerie',
  'imageGallery.empty': 'Aucune image à afficher.',
  'imageGallery.loadError': 'Impossible de charger cette image.',

  // Overflow list
  'overflowList.list': 'Éléments',
  'overflowList.showMore': {
    one: 'Afficher {count} élément de plus',
    other: 'Afficher {count} éléments de plus',
  },
  'overflowList.menu': 'Autres éléments',

  // QR code
  'qrCode.label': 'Code QR',
  'qrCode.labelFor': 'Code QR pour {value}',
  'qrCode.empty': 'Saisissez un texte pour créer un code QR.',
  'qrCode.tooLong': 'Le texte est trop long pour un code QR (au plus {maxBytes} octets à ce niveau).',
  'qrCode.download': 'Télécharger le SVG',
  'qrCode.downloaded': 'Code QR téléchargé.',

  // Snap row
  'snapRow.label': 'Rangée de cartes',
  'snapRow.previous': 'Carte précédente',
  'snapRow.next': 'Carte suivante',
  'snapRow.item': 'Aller à la carte {index} sur {total}',

  // Upload
  'upload.placeholder': 'Déposez les fichiers ici ou cliquez pour parcourir',
  'upload.maxSize': 'Taille max. : {size}',
  'upload.removeFile': 'Retirer {name}',
  'upload.label': 'Importer des fichiers',
  'upload.required': 'Veuillez sélectionner un fichier.',
  'upload.rejectedType': '{name} : ce type de fichier n’est pas autorisé.',
  'upload.rejectedSize': '{name} : le fichier est trop volumineux.',
  'upload.rejectedCount': '{name} : trop de fichiers.',
}

export const fr = defineLocale('fr', frMessages)
