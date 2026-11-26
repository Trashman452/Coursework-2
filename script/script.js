import Initialisation from '../src/init.js'
import Modal from '../src/modal.js'

document.addEventListener('DOMContentLoaded', function () {
    const modal = new Modal()
    const start = new Initialisation(modal)

    start.init('API/tariffs.json')
})
