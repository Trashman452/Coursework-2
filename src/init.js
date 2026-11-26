const section = document.querySelector('.insurance-type-window')

export default class Initialisation {
    constructor(modal) {
        this.modal = modal
    }

    async init(apiPath) {
        try {
            const response = await fetch(apiPath)
            if (!response.ok) {
                throw new Error(`Файл не найден: ${response.status}`)
            }
            this.tariffs = await response.json()
            this.modal.tariffs = this.tariffs
            this.renderCards()
        } catch (err) {
            console.error('Не удалось загрузить тарифы:', err.message)
        }
    }

    renderCards() {
        for (const [name, tariff] of Object.entries(this.tariffs)) {
            const card = document.createElement('button')
            card.type = 'button'
            card.className = 'insurance-card'
            card.dataset.type = name

            const title = document.createElement('h2')
            title.className = 'insurance-card-title'
            title.textContent = tariff.title
            card.appendChild(title)

            card.addEventListener('click', () => this.modal.openModal(name))
            section.appendChild(card)
        }
    }
}