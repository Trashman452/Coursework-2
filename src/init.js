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

    attachCardEffects(card, shadow) {
        const onMove = (event) => {
            const rect = card.getBoundingClientRect()
            const x = (event.clientX - rect.left) / rect.width
            const y = (event.clientY - rect.top) / rect.height
            const maxTilt = 12

            const dx = x - 0.5
            const dy = y - 0.5
            const tilt = Math.min(1, Math.hypot(dx, dy) * 2)

            card.style.setProperty('--x', `${x * 100}%`)
            card.style.setProperty('--y', `${y * 100}%`)
            card.style.transform =
                `translateZ(40px) rotateY(${dx * 2 * maxTilt}deg)` +
                ` rotateX(${-dy * 2 * maxTilt}deg)`

            shadow.style.setProperty('--sx', `${-dx * 25}px`)
            shadow.style.setProperty('--sy', `${-dy * 25}px`)
            shadow.style.setProperty('--ss', (1 + tilt * 0.1).toFixed(3))
            shadow.style.setProperty('--sb', `${8 + tilt * 10}px`)
        }

        const onLeave = () => {
            card.style.transform = ''
            for (const p of ['--x', '--y', '--sx', '--sy', '--ss', '--sb']) {
                card.style.removeProperty(p)
                shadow.style.removeProperty(p)
            }
        }

        card.addEventListener('mousemove', onMove)
        card.addEventListener('mouseleave', onLeave)
    }

    renderCards() {
        if (!section) return

        section.querySelectorAll('.insurance-card, .card-shadow')
            .forEach(el => el.remove())

        let index = 0
        for (const [name, tariff] of Object.entries(this.tariffs)) {
            const col = 2 + (index % 4) * 10
            const row = 3 + Math.floor(index / 4) * 7
            const placement = `${row} / ${col} / span 6 / span 9`

            const card = document.createElement('button')
            card.className = 'insurance-card'
            card.type = 'button'
            card.dataset.type = name
            card.style.gridArea = placement
            card.style.zIndex = '2'

            const inner = document.createElement('div')
            inner.className = 'card-inner'

            const cardTitle = document.createElement('h2')
            cardTitle.className = 'insurance-card-title'
            cardTitle.textContent = tariff.title
            inner.appendChild(cardTitle)

            const divider = document.createElement('div')
            divider.className = 'decor-line'
            inner.appendChild(divider)

            const description = document.createElement('p')
            description.className = 'card-description'
            description.textContent = tariff.description ?? 'Полис оформляется онлайн за 5 минут'
            inner.appendChild(description)

            card.appendChild(inner)

            card.addEventListener('click', () => this.modal.openModal(name, card))

            const shadow = document.createElement('span')
            shadow.className = 'card-shadow'
            shadow.style.gridArea = placement
            shadow.style.zIndex = '1'

            section.appendChild(card)
            section.appendChild(shadow)

            this.attachCardEffects(card, shadow)
            index++
        }
    }
}