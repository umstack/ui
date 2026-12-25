import { defineLocale, type LocalizedMessages } from '@umstack/core/i18n'

/** App-supplied Spanish (es) locale pack for the playground. Not checked by a native speaker. */
export const esMessages: LocalizedMessages = {
  // Alert
  'alert.dismiss': 'Cerrar',

  // Autocomplete & MultiAutocomplete
  'autocomplete.suggestions': 'Sugerencias',
  'autocomplete.loading': 'Cargando sugerencias…',
  'autocomplete.empty': 'No se encontraron resultados',
  'autocomplete.results': {
    one: '{count} sugerencia disponible.',
    other: '{count} sugerencias disponibles.',
  },
  'autocomplete.selectedValues': 'Valores seleccionados de {label}',
  'autocomplete.removeItem': 'Quitar {label}',
  'autocomplete.clearSelection': 'Borrar selección',
  'autocomplete.clearInput': 'Borrar entrada',
  'autocomplete.showSuggestions': 'Mostrar sugerencias',
  'autocomplete.toggleSuggestions': 'Alternar sugerencias',
  'autocomplete.requiredMultiple': 'Selecciona al menos una opción.',
  'autocomplete.requiredSingle': 'Selecciona una opción.',
  'autocomplete.chooseFromList': 'Elige una opción de la lista.',

  // Avatar & AvatarGroup
  'avatar.default': 'Avatar',
  'avatar.group': 'Avatares',
  'avatar.moreUsers': {
    one: '{count} usuario más',
    other: '{count} usuarios más',
  },

  // Banner
  'banner.region': 'Anuncio',
  'banner.dismiss': 'Cerrar',

  // Breadcrumbs
  'breadcrumbs.label': 'Ruta de navegación',

  // Calendar
  'calendar.label': 'Calendario',
  'calendar.previousMonth': 'Mes anterior',
  'calendar.nextMonth': 'Mes siguiente',
  'calendar.month': 'Mes',
  'calendar.year': 'Año',

  // Carousel
  'carousel.carousel': 'carrusel',
  'carousel.slide': 'diapositiva',
  'carousel.viewport': 'Diapositivas',
  'carousel.previous': 'Diapositiva anterior',
  'carousel.next': 'Diapositiva siguiente',
  'carousel.start': 'Iniciar rotación de diapositivas',
  'carousel.stop': 'Detener rotación de diapositivas',
  'carousel.indicators': 'Elegir diapositiva para mostrar',
  'carousel.positionSingle': '{first} de {count}',
  'carousel.positionRange': '{first} a {last} de {count}',

  // Charts
  'chart.dataTable': 'Tabla de datos',
  'chart.empty': 'No hay datos para mostrar',
  'chart.missing': 'Sin datos',
  'chart.category': 'Categoría',
  'chart.value': 'Valor',
  'chart.share': 'Proporción',
  'chart.total': 'Total',
  'chart.explore': 'Explorar valores',
  'chart.date': 'Fecha',
  'chart.previousPeriod': 'Período anterior',
  'chart.change': 'Cambio',
  'chart.primaryAxis': 'Eje principal',
  'chart.secondaryAxis': 'Eje secundario',
  'chart.compareTitle': '{current} frente a {previous}',
  'chart.valuesRange': ', valores de {min} a {max}',
  'chart.withoutData': ', {count} sin datos',
  'chart.summarySparkline': 'Tendencia de {points}{gaps}',
  'chart.summarySparklineRange': 'Tendencia de {points} de {min} a {max}, primero {first}, último {last}{gaps}',
  'chart.summaryHeatmap': 'Mapa de calor con {rows} y {columns}{values}{gaps}',
  'chart.summaryCalendar': 'Mapa de calor de calendario{values}{gaps}',
  'chart.summaryCalendarRange': 'Mapa de calor de calendario del {first} al {last}{values}{gaps}',
  'chart.summaryDonut': 'Gráfico de anillo con {items}',
  'chart.summaryDonutTotal': 'Gráfico de anillo con {items}, total {total}',
  'chart.summaryLine': 'Gráfico de líneas con {series} y {categories}{values}',
  'chart.summaryBar': 'Gráfico de barras con {series} y {categories}{values}',
  'chart.unitValue': { one: '{count} valor', other: '{count} valores' },
  'chart.unitRow': { one: '{count} fila', other: '{count} filas' },
  'chart.unitColumn': { one: '{count} columna', other: '{count} columnas' },
  'chart.unitCell': { one: '{count} celda', other: '{count} celdas' },
  'chart.unitDay': { one: '{count} día', other: '{count} días' },
  'chart.unitItem': { one: '{count} elemento', other: '{count} elementos' },
  'chart.unitSeries': { one: '{count} serie', other: '{count} series' },
  'chart.unitCategory': { one: '{count} categoría', other: '{count} categorías' },

  // ChatMessage & ChatMessageList
  'chat.sending': 'Enviando',
  'chat.sent': 'Enviado',
  'chat.delivered': 'Entregado',
  'chat.read': 'Leído',
  'chat.streaming': 'Escribiendo',
  'chat.failed': 'Error al enviar',
  'chat.sources': 'Fuentes',
  'chat.actions': 'Acciones del mensaje',
  'chat.newTab': 'se abre en una pestaña nueva',
  'chat.messages': 'Mensajes',
  'chat.latest': 'Ir al último',
  'chat.newMessages': { one: '1 mensaje nuevo', other: '{count} mensajes nuevos' },
  'chat.loadOlder': 'Cargar mensajes anteriores',
  'chat.loadingOlder': 'Cargando mensajes anteriores',
  'chat.olderLoaded': { one: '1 mensaje anterior cargado', other: '{count} mensajes anteriores cargados' },
  'chat.writing': '{author} está escribiendo',

  // CheckboxGroup
  'checkboxGroup.invalid': 'Selección no válida.',
  'checkboxGroup.required': 'Selecciona al menos una opción.',

  // Chip
  'chip.close': 'Cerrar',

  // ColorPicker
  'colorPicker.field': 'Color',
  'colorPicker.picker': 'Elegir color',
  'colorPicker.opacity': 'Opacidad',
  'colorPicker.swatches': 'Muestras',
  'colorPicker.empty': 'Sin color',
  'colorPicker.invalid': 'Introduce un color como #006fee.',
  'colorPicker.opaque': 'Introduce un color sin transparencia.',
  'colorPicker.required': 'Elige un color.',

  // CommandPalette
  'commandPalette.label': 'Paleta de comandos',
  'commandPalette.placeholder': 'Buscar comandos…',
  'commandPalette.close': 'Cerrar',
  'commandPalette.loading': 'Cargando comandos…',
  'commandPalette.empty': 'No se encontraron comandos',
  'commandPalette.results': { one: '{count} comando disponible.', other: '{count} comandos disponibles.' },

  // CopyButton
  'copyButton.copy': 'Copiar',
  'copyButton.copying': 'Copiando…',
  'copyButton.copied': 'Copiado',
  'copyButton.error': 'Error al copiar',
  'copyButton.clipboardUnavailable': 'El acceso al portapapeles no está disponible',

  // Date, DateInput & DatePicker
  'date.required': 'Selecciona una fecha.',
  'date.invalid': 'Introduce una fecha válida.',
  'date.min': 'La fecha debe ser el {min} o posterior.',
  'date.max': 'La fecha debe ser el {max} o anterior.',
  'date.unavailable': 'Esta fecha no está disponible.',
  'date.incomplete': 'Completa la fecha.',
  'date.empty': 'Vacío',
  'date.field': 'Fecha',
  'date.clear': 'Borrar fecha',
  'date.openCalendar': 'Abrir calendario',
  'date.closeCalendar': 'Cerrar calendario',
  'date.chooseDate': 'Elegir fecha',
  'date.calendarWithLabel': 'Calendario de {label}',

  // Dialog (Modal, Drawer, AlertDialog)
  'dialog.close': 'Cerrar',

  // DiffViewer
  'diffViewer.before': 'Antes',
  'diffViewer.after': 'Después',
  'diffViewer.line': 'Línea',
  'diffViewer.text': 'Texto comparado',
  'diffViewer.removedLine': 'Línea eliminada:',
  'diffViewer.addedLine': 'Línea añadida:',
  'diffViewer.emptyLine': 'vacía',
  'diffViewer.spaces': { one: '{count} espacio', other: '{count} espacios' },
  'diffViewer.removedStart': 'eliminado:',
  'diffViewer.removedEnd': 'fin del texto eliminado',
  'diffViewer.addedStart': 'añadido:',
  'diffViewer.addedEnd': 'fin del texto añadido',
  'diffViewer.previous': 'Cambio anterior',
  'diffViewer.next': 'Cambio siguiente',
  'diffViewer.view': 'Vista',
  'diffViewer.split': 'Lado a lado',
  'diffViewer.unified': 'Una columna',
  'diffViewer.comparing': 'Comparando…',
  'diffViewer.same': 'Los textos son iguales.',
  'diffViewer.summary': '{changes}: {removed} eliminadas, {added} añadidas',
  'diffViewer.changes': { one: '{count} cambio', other: '{count} cambios' },
  'diffViewer.lines': { one: '{count} línea', other: '{count} líneas' },
  'diffViewer.position': 'Cambio {change} de {changes}',
  'diffViewer.showUnchanged': { one: 'Mostrar {count} línea sin cambios', other: 'Mostrar {count} líneas sin cambios' },
  'diffViewer.hideUnchanged': { one: 'Ocultar {count} línea sin cambios', other: 'Ocultar {count} líneas sin cambios' },
  'diffViewer.previousPart': 'Parte anterior',
  'diffViewer.nextPart': 'Parte siguiente',
  'diffViewer.part': 'Parte {part} de {parts}',
  'diffViewer.tooLong': 'Estos textos son demasiado largos para compararlos aquí. El límite es de {limit} caracteres por texto.',

  // FileViewer
  'fileViewer.viewer': 'Visor de archivos',
  'fileViewer.file': 'Archivo',
  'fileViewer.tools': 'Herramientas de archivo',
  'fileViewer.previous': 'Archivo anterior',
  'fileViewer.next': 'Archivo siguiente',
  'fileViewer.zoomIn': 'Acercar',
  'fileViewer.zoomOut': 'Alejar',
  'fileViewer.zoomReset': 'Restablecer zoom',
  'fileViewer.rotate': 'Girar',
  'fileViewer.download': 'Descargar',
  'fileViewer.retry': 'Intentar de nuevo',
  'fileViewer.loading': 'Cargando…',
  'fileViewer.error': 'No se pudo cargar este archivo.',
  'fileViewer.unsupported': 'Este tipo de archivo no se puede mostrar aquí. Descárgalo para abrirlo en otra aplicación.',
  'fileViewer.noPdfViewer': 'Este navegador no puede mostrar archivos PDF aquí. Descarga el archivo para abrirlo.',
  'fileViewer.empty': 'No hay ningún archivo para mostrar.',
  'fileViewer.truncated': 'Solo se muestra el principio de este archivo. Descárgalo para leer el resto.',
  'fileViewer.downloading': 'Preparando la descarga…',
  'fileViewer.downloaded': 'Descarga iniciada.',
  'fileViewer.downloadFailed': 'La descarga falló. Selecciona Descargar de nuevo para abrir el archivo en una pestaña nueva.',
  'fileViewer.position': '{index} de {count}',
  'fileViewer.rotated': 'Girado {degrees}°',

  // Input
  'input.clear': 'Borrar entrada',
  'input.showPassword': 'Mostrar contraseña',
  'input.hidePassword': 'Ocultar contraseña',

  // InputMask
  'inputMask.incomplete': 'Completa todos los caracteres.',

  // InputOTP
  'inputOtp.label': 'Contraseña de un solo uso',
  'inputOtp.digit': 'Dígito {index} de {length}',

  // Kanban
  'kanban.instructions': 'Pulsa Espacio o Intro para levantar la tarjeta, las teclas de flecha para elegir un lugar, Espacio o Intro para soltarla y Escape para cancelar. Las teclas de flecha solas van a otras tarjetas.',
  'kanban.move': 'Mover {card}',
  'kanban.moveTo': 'Mover {card} a…',
  'kanban.moveUp': 'Subir',
  'kanban.moveDown': 'Bajar',
  'kanban.toColumn': 'Mover a {column}',
  'kanban.full': 'Llena',
  'kanban.empty': 'Sin tarjetas',
  'kanban.cards': { one: '{count} tarjeta', other: '{count} tarjetas' },
  'kanban.cardsWithLimit': '{cards}, límite {limit}',
  'kanban.lifted': 'Tarjeta {card} levantada. {column}, posición {position} de {count}.',
  'kanban.over': '{column}, posición {position} de {count}.',
  'kanban.columnFull': '{column} está llena.',
  'kanban.cancelled': 'Movimiento cancelado. {card} permanece en {column}.',
  'kanban.moving': 'Moviendo {card} a {column}…',
  'kanban.moved': '{card} se movió a {column}, posición {position} de {count}.',
  'kanban.returned': '{card} no se movió. Volvió a {column}.',
  'kanban.fixed': '{card} no se puede mover.',

  // Kbd
  'kbd.command': 'Comando',
  'kbd.shift': 'Mayús',
  'kbd.ctrl': 'Control',
  'kbd.option': 'Opción',
  'kbd.enter': 'Intro',
  'kbd.delete': 'Suprimir',
  'kbd.escape': 'Escape',
  'kbd.tab': 'Tab',
  'kbd.capslock': 'Bloq Mayús',
  'kbd.up': 'Arriba',
  'kbd.right': 'Derecha',
  'kbd.down': 'Abajo',
  'kbd.left': 'Izquierda',
  'kbd.pageup': 'Re Pág',
  'kbd.pagedown': 'Av Pág',
  'kbd.home': 'Inicio',
  'kbd.end': 'Fin',
  'kbd.help': 'Ayuda',
  'kbd.space': 'Espacio',

  // MoneyField
  'moneyField.field': 'Importe',
  'moneyField.currency': 'Moneda',
  'moneyField.increase': 'Aumentar importe',
  'moneyField.decrease': 'Disminuir importe',
  'moneyField.required': 'Introduce un importe.',
  'moneyField.invalid': 'Introduce un importe como {example}.',
  'moneyField.decimals': 'Introduce como máximo {digits} decimales para {currency}.',
  'moneyField.whole': 'Introduce un importe entero para {currency}.',
  'moneyField.otherCurrency': 'Introduce un importe en {currencies}.',
  'moneyField.negative': 'Introduce un importe de cero o más.',
  'moneyField.min': 'Introduce {min} o más.',
  'moneyField.max': 'Introduce {max} o menos.',

  // Navbar
  'navbar.toggleNavigation': 'Alternar navegación',

  // NaturalDateInput
  'naturalDate.field': 'Fecha',
  'naturalDate.accept': 'Aceptar',
  'naturalDate.clear': 'Borrar fecha',
  'naturalDate.interpreted': 'Interpretado como {formatted}',
  'naturalDate.hint': 'Pulsa Intro o Aceptar para confirmar',
  'naturalDate.accepted': 'Fecha establecida en {formatted}',
  'naturalDate.cleared': 'Fecha borrada',
  'naturalDate.required': 'Introduce una fecha.',
  'naturalDate.invalid': 'No se pudo entender esta fecha. Prueba con "tomorrow", "15 Jan" o "2026-01-15".',
  'naturalDate.beforeMin': 'La fecha debe ser el {min} o posterior.',
  'naturalDate.afterMax': 'La fecha debe ser el {max} o anterior.',
  'naturalDate.unavailable': 'Esta fecha no está disponible.',
  'naturalDate.unaccepted': 'Pulsa Intro o Aceptar para confirmar la fecha interpretada.',

  // NumberInput
  'numberInput.increase': 'Aumentar valor',
  'numberInput.decrease': 'Disminuir valor',

  // Pagination
  'pagination.label': 'Paginación',
  'pagination.previous': 'Página anterior',
  'pagination.next': 'Página siguiente',
  'pagination.page': 'Página {page}',
  'pagination.jumpBackward': 'Saltar hacia atrás',
  'pagination.jumpForward': 'Saltar hacia adelante',

  // PhoneField
  'phoneField.field': 'Número de teléfono',
  'phoneField.country': 'País',
  'phoneField.noCountry': 'sin seleccionar',
  'phoneField.search': 'Buscar países',
  'phoneField.empty': 'No se encontraron países.',
  'phoneField.results': { one: '{count} país disponible.', other: '{count} países disponibles.' },
  'phoneField.required': 'Introduce un número de teléfono.',
  'phoneField.countryRequired': 'Elige un país.',
  'phoneField.unknownCountry': 'Empieza con un código de país, como +380.',
  'phoneField.unavailable': 'No se aceptan números de este país.',
  'phoneField.tooShort': 'Este número es demasiado corto.',
  'phoneField.tooLong': 'Este número es demasiado largo.',

  // ProductTour & FeatureHint
  'productTour.progress': 'Paso {current} de {total}',
  'productTour.previous': 'Anterior',
  'productTour.next': 'Siguiente',
  'productTour.done': 'Listo',
  'productTour.skip': 'Omitir recorrido',
  'productTour.gotIt': 'Entendido',

  // ProgressCircle
  'progressCircle.label': 'Progreso',

  // SearchInput
  'searchInput.placeholder': 'Buscar…',
  'searchInput.label': 'Buscar',
  'searchInput.clear': 'Borrar {label}',
  'searchInput.clearDefault': 'Borrar búsqueda',

  // Select
  'select.clear': 'Borrar selección',

  // SidebarNav
  'sidebarNav.label': 'Navegación',

  // SignaturePad
  'signaturePad.field': 'Firma',
  'signaturePad.hint': 'Firma aquí',
  'signaturePad.type': 'O escribe tu nombre',
  'signaturePad.undo': 'Deshacer',
  'signaturePad.clear': 'Borrar',
  'signaturePad.empty': 'Sin firma',
  'signaturePad.drawn': 'Firma dibujada',
  'signaturePad.typed': 'Firma escrita',
  'signaturePad.required': 'Dibuja tu firma o escribe tu nombre.',

  // Snippet
  'snippet.copy': 'Copiar al portapapeles',

  // Spinner
  'spinner.label': 'Cargando',

  // Stat
  'stat.increasing': 'En aumento: ',
  'stat.decreasing': 'En descenso: ',
  'stat.unchanged': 'Sin cambios: ',

  // Stepper
  'stepper.label': 'Progreso',
  'stepper.step': 'Paso {step}',
  'stepper.stepWithTitle': 'Paso {step}: {title}',

  // Textarea
  'textarea.clear': 'Borrar área de texto',

  // Timeline
  'timeline.label': 'Línea de tiempo',

  // Toast
  'toast.notifications': 'Notificaciones',
  'toast.dismiss': 'Cerrar',

  // TransferList
  'transferList.field': 'Lista de transferencia',
  'transferList.available': 'Disponibles',
  'transferList.chosen': 'Elegidos',
  'transferList.search': 'Buscar',
  'transferList.selectAll': 'Seleccionar todo',
  'transferList.selectShown': 'Seleccionar todo lo mostrado',
  'transferList.moveUp': 'Subir',
  'transferList.moveDown': 'Bajar',
  'transferList.empty': 'Sin elementos',
  'transferList.noResults': 'Sin coincidencias',
  'transferList.required': 'Elige al menos un elemento.',
  'transferList.move': 'Mover selección a {destination}',
  'transferList.items': { one: '{count} elemento', other: '{count} elementos' },
  'transferList.selectedCount': '{selected} de {total} seleccionados',
  'transferList.selectedCountHidden': '{selected} de {total} seleccionados, {hidden} sin mostrar',
  'transferList.results': { one: '1 coincidencia', other: '{count} coincidencias' },
  'transferList.moved': '{item} se movió a {destination}.',
  'transferList.reordered': '{item} se movió a la posición {position} de {total}.',

  // TreeView
  'tree.empty': 'Sin elementos',
  'tree.loading': 'Cargando…',
  'tree.loaded': 'Cargado',
  'tree.loadError': 'No se pudieron cargar los elementos. Inténtalo de nuevo',

  // TreeSelect
  'treeSelect.field': 'Elementos',
  'treeSelect.placeholder': 'Elegir…',
  'treeSelect.search': 'Buscar',
  'treeSelect.clear': 'Borrar selección',
  'treeSelect.matches': { one: '1 coincidencia', other: '{count} coincidencias' },
  'treeSelect.noMatches': 'Sin coincidencias',
  'treeSelect.empty': 'Sin elementos',
  'treeSelect.loading': 'Cargando…',
  'treeSelect.loaded': 'Cargado',
  'treeSelect.loadError': 'No se pudieron cargar los elementos. Inténtalo de nuevo',
  'treeSelect.required': 'Elige un elemento.',

  // Audio and video players
  'mediaPlayer.play': 'Reproducir',
  'mediaPlayer.pause': 'Pausar',
  'mediaPlayer.mute': 'Silenciar',
  'mediaPlayer.unmute': 'Activar el sonido',
  'mediaPlayer.volume': 'Volumen',
  'mediaPlayer.speed': 'Velocidad de reproducción',
  'mediaPlayer.timeDisplay': '{current} de {total}',
  'mediaPlayer.loading': 'Cargando…',
  'mediaPlayer.playBlocked': 'El navegador no inició la reproducción. Pulsa «Reproducir» otra vez.',
  'audioPlayer.player': 'Reproductor de audio',
  'audioPlayer.seek': 'Posición en la grabación',
  'audioPlayer.skipBack': {
    one: 'Retroceder {count} segundo',
    other: 'Retroceder {count} segundos',
  },
  'audioPlayer.skipForward': {
    one: 'Avanzar {count} segundo',
    other: 'Avanzar {count} segundos',
  },
  'audioPlayer.markers': 'Marcas de tiempo',
  'audioPlayer.markerAt': '{label} en {time}',
  'audioPlayer.jumpedToMarker': 'Salto a «{label}» en {time}',
  'audioPlayer.loadError': 'No se pudo reproducir este archivo de audio.',
  'videoPlayer.player': 'Reproductor de vídeo',
  'videoPlayer.seek': 'Posición en el vídeo',
  'videoPlayer.captions': 'Subtítulos',
  'videoPlayer.captionsOff': 'Subtítulos desactivados',
  'videoPlayer.captionTrack': 'Idioma de los subtítulos',
  'videoPlayer.trackSelected': 'Subtítulos: {label}',
  'videoPlayer.fullscreen': 'Pantalla completa',
  'videoPlayer.exitFullscreen': 'Salir de pantalla completa',
  'videoPlayer.pictureInPicture': 'Activar imagen en imagen',
  'videoPlayer.exitPictureInPicture': 'Salir de imagen en imagen',
  'videoPlayer.transcript': 'Transcripción',
  'videoPlayer.loadError': 'No se pudo reproducir este vídeo.',

  // Image comparison
  'imageCompare.label': 'Comparación de imágenes',
  'imageCompare.before': 'Antes',
  'imageCompare.after': 'Después',
  'imageCompare.slider': 'Límite entre «{before}» y «{after}»',
  'imageCompare.valueText': '{before}: {beforePercent} %, {after}: {afterPercent} %',

  // Image gallery
  'imageGallery.gallery': 'Galería de imágenes',
  'imageGallery.fullscreen': 'Visor de imágenes a pantalla completa',
  'imageGallery.openImage': 'Abrir la imagen {index} de {total}',
  'imageGallery.openNamedImage': 'Abrir «{alt}» ({index} de {total})',
  'imageGallery.close': 'Cerrar la vista completa',
  'imageGallery.previous': 'Imagen anterior',
  'imageGallery.next': 'Imagen siguiente',
  'imageGallery.zoomIn': 'Ampliar',
  'imageGallery.zoomOut': 'Reducir',
  'imageGallery.resetZoom': 'Restablecer el zoom',
  'imageGallery.zoomLevel': 'Zoom {percent} %',
  'imageGallery.imageOf': 'Imagen {index} de {total}',
  'imageGallery.namedImageOf': 'Imagen {index} de {total}: {alt}',
  'imageGallery.thumbnails': 'Miniaturas de la galería',
  'imageGallery.empty': 'No hay imágenes que mostrar.',
  'imageGallery.loadError': 'No se pudo cargar esta imagen.',

  // Overflow list
  'overflowList.list': 'Elementos',
  'overflowList.showMore': {
    one: 'Mostrar {count} elemento más',
    other: 'Mostrar {count} elementos más',
  },
  'overflowList.menu': 'Más elementos',

  // QR code
  'qrCode.label': 'Código QR',
  'qrCode.labelFor': 'Código QR de {value}',
  'qrCode.empty': 'Escribe un texto para crear un código QR.',
  'qrCode.tooLong': 'El texto es demasiado largo para un código QR (máximo de {maxBytes} bytes en este nivel).',
  'qrCode.download': 'Descargar SVG',
  'qrCode.downloaded': 'Código QR descargado.',

  // Snap row
  'snapRow.label': 'Fila de tarjetas',
  'snapRow.previous': 'Tarjeta anterior',
  'snapRow.next': 'Tarjeta siguiente',
  'snapRow.item': 'Ir a la tarjeta {index} de {total}',

  // Upload
  'upload.placeholder': 'Arrastra archivos aquí o haz clic para explorar',
  'upload.maxSize': 'Tamaño máximo: {size}',
  'upload.removeFile': 'Quitar {name}',
  'upload.label': 'Subir archivos',
  'upload.required': 'Selecciona un archivo.',
  'upload.rejectedType': '{name}: tipo de archivo no permitido.',
  'upload.rejectedSize': '{name}: el archivo es demasiado grande.',
  'upload.rejectedCount': '{name}: demasiados archivos.',
}

export const es = defineLocale('es', esMessages)
