document.addEventListener('DOMContentLoaded', () => {
    const listContainer = document.getElementById('list-container');
    const sidebarNav = document.getElementById('sidebar-nav');
    
    // Elementos Responsive Mobile
    const sidebar = document.getElementById('sidebar');
    const menuToggle = document.getElementById('menu-toggle');
    const hamburgerIcon = document.getElementById('hamburger-icon');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    const sidebarCloseBtn = document.getElementById('sidebar-close');

    // Elementos del Modal
    const modal = document.getElementById('allergen-modal');
    const modalCloseBtn = document.getElementById('modal-close');
    const modalTag = document.getElementById('modal-tag');
    const modalTitle = document.getElementById('modal-title');
    const modalDescription = document.getElementById('modal-description');

    let globalAlergenos = {};

    // Agrupación lógica de categorías para el Sidebar
    const LOGICAL_GROUPS = [
        {
            title: "Gastronomía",
            categories: ["Piqueos", "Piqueos Calientes", "Finger Food", "Selección Montenegro", "Brasas & Parrilla", "Ocasión o Temporada", "Acompañamientos", "Ensaladas", "Postres"]
        },
        {
            title: "Coctelería",
            categories: ["Coctelería de Autor", "Martinis Montenegro", "Mocktail de Autor", "Spritz", "Sour", "Coctelería Clásica"]
        },
        {
            title: "Destilados & Cervezas",
            categories: ["Pisco", "Gin", "Vodka", "Whisky", "Tequila", "Ron", "Fernet", "Cerveza"]
        },
        {
            title: "Vinos",
            categories: ["Sauvignon Blanc", "Sauvignon Gris", "Chardonnay", "Carmenere", "Pinot Noir", "Cabernet Sauvignon", "Merlot", "Ensamblaje", "Espumante & Champagne", "Rosé", "Grandes Vinos", "Vinos por Copa"]
        },
        {
            title: "Sin Alcohol & Cafetería",
            categories: ["Jugos", "Bebidas", "Red Bull", "Aguas", "Cafetería", "Té e Infusiones"]
        }
    ];

    fetch('platos.json')
        .then(response => {
            if (!response.ok) throw new Error('Error al cargar la red');
            return response.json();
        })
        .then(data => {
            globalAlergenos = data.alergenos || {};
            renderSidebar(data.categorias);
            renderList(data.categorias, globalAlergenos);
            setupScrollSpy();
        })
        .catch(error => {
            console.error('Error fetching data:', error);
            listContainer.innerHTML = '<p style="color: red; padding: 2rem; border: 1px dashed red;">Error al cargar los datos (platos.json). Asegúrate de estar corriendo esto bajo un servidor local HTTP.</p>';
        });

    // Función auxiliar para extraer el valor numérico del precio (ej: "$21.000" -> 21000)
    function parsePrice(priceStr) {
        if (!priceStr) return 0;
        const num = priceStr.replace(/[^\d]/g, '');
        return num ? parseInt(num, 10) : 0;
    }

    // Control de Apertura/Cierre del Sidebar Móvil
    function toggleMobileSidebar(open) {
        const shouldOpen = open !== undefined ? open : !sidebar.classList.contains('open');
        if (shouldOpen) {
            sidebar.classList.add('open');
            sidebarOverlay.classList.add('active');
            if (hamburgerIcon) hamburgerIcon.classList.add('open');
        } else {
            sidebar.classList.remove('open');
            sidebarOverlay.classList.remove('active');
            if (hamburgerIcon) hamburgerIcon.classList.remove('open');
        }
    }

    if (menuToggle) menuToggle.addEventListener('click', () => toggleMobileSidebar());
    if (sidebarOverlay) sidebarOverlay.addEventListener('click', () => toggleMobileSidebar(false));
    if (sidebarCloseBtn) sidebarCloseBtn.addEventListener('click', () => toggleMobileSidebar(false));

    function getSlug(text) {
        return text.toLowerCase()
            .replace(/[^\w\s-]/g, '')
            .replace(/\s+/g, '-');
    }

    function renderSidebar(categorias) {
        sidebarNav.innerHTML = '';
        const categoriasExistentes = new Set(categorias.map(c => c.nombre));

        LOGICAL_GROUPS.forEach(group => {
            const catInGroup = group.categories.filter(catName => categoriasExistentes.has(catName));
            
            if (catInGroup.length > 0) {
                const groupContainer = document.createElement('div');
                groupContainer.className = 'nav-group';

                const groupTitle = document.createElement('div');
                groupTitle.className = 'nav-group-title';
                groupTitle.textContent = group.title;
                groupContainer.appendChild(groupTitle);

                const ul = document.createElement('ul');
                ul.className = 'nav-list';

                catInGroup.forEach(catName => {
                    const li = document.createElement('li');
                    const a = document.createElement('a');
                    a.className = 'nav-link';
                    a.textContent = catName;
                    const slug = getSlug(catName);
                    a.href = `#${slug}`;
                    
                    a.addEventListener('click', (e) => {
                        e.preventDefault();
                        toggleMobileSidebar(false);
                        const targetEl = document.getElementById(slug);
                        if (targetEl) {
                            if (targetEl.classList.contains('collapsed')) {
                                targetEl.classList.remove('collapsed');
                            }
                            targetEl.scrollIntoView({ behavior: 'smooth' });
                        }
                    });

                    li.appendChild(a);
                    ul.appendChild(li);
                });

                groupContainer.appendChild(ul);
                sidebarNav.appendChild(groupContainer);
            }
        });
    }

    function createTag(alergenoId, alergenosDict) {
        const span = document.createElement('span');
        span.className = 'tag';
        span.setAttribute('role', 'button');
        span.setAttribute('tabindex', '0');
        
        const info = alergenosDict[alergenoId] || {
            nombre: alergenoId,
            color: '#64748b',
            bg: '#f1f5f9',
            descripcion: `Información sobre el alérgeno (${alergenoId}).`
        };
        
        span.textContent = info.nombre;
        span.style.color = info.color;
        span.style.backgroundColor = info.bg;
        span.style.borderColor = info.color + '40'; 

        const handleInteraction = (e) => {
            e.preventDefault();
            e.stopPropagation();
            openModal(alergenoId);
        };

        span.addEventListener('click', handleInteraction);
        span.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                handleInteraction(e);
            }
        });

        return span;
    }

    function openModal(alergenoId) {
        const info = globalAlergenos[alergenoId] || {
            nombre: alergenoId,
            color: '#64748b',
            bg: '#f1f5f9',
            descripcion: `Información sobre el alérgeno (${alergenoId}).`
        };

        modalTag.textContent = info.nombre;
        modalTag.style.color = info.color;
        modalTag.style.backgroundColor = info.bg;
        modalTag.style.borderColor = info.color + '40';

        modalTitle.textContent = 'Alérgeno';
        modalDescription.textContent = info.descripcion || 'Sin descripción disponible para este alérgeno.';

        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal();
        }
    });

    function renderList(categorias, alergenosDict) {
        listContainer.innerHTML = ''; 
        
        categorias.forEach(cat => {
            const group = document.createElement('div');
            group.className = 'category-group';
            const slug = getSlug(cat.nombre);
            group.id = slug;
            
            const headerDiv = document.createElement('div');
            headerDiv.className = 'category-header';

            const title = document.createElement('h2');
            title.textContent = cat.nombre;

            const toggleBtn = document.createElement('button');
            toggleBtn.className = 'category-toggle-btn';
            toggleBtn.setAttribute('aria-label', `Colapsar categoría ${cat.nombre}`);
            toggleBtn.innerHTML = '<span class="toggle-icon">▼</span>';

            headerDiv.appendChild(title);
            headerDiv.appendChild(toggleBtn);

            headerDiv.addEventListener('click', () => {
                group.classList.toggle('collapsed');
            });

            group.appendChild(headerDiv);

            const itemsContainer = document.createElement('div');
            itemsContainer.className = 'category-items';

            // ORDENAR AL RENDERIZAR: De mayor a menor precio (Descendente)
            const sortedPlatos = [...cat.platos].sort((a, b) => parsePrice(b.precio) - parsePrice(a.precio));

            sortedPlatos.forEach(plato => {
                const row = document.createElement('div');
                row.className = 'item-row';

                const nameDiv = document.createElement('div');
                nameDiv.className = 'item-name';
                nameDiv.textContent = plato.nombre;
                
                const descDiv = document.createElement('div');
                descDiv.className = 'item-desc';
                descDiv.textContent = plato.descripcion || '-';

                const tagsDiv = document.createElement('div');
                tagsDiv.className = 'item-tags';
                
                if (plato.alergenos && plato.alergenos.length > 0) {
                    plato.alergenos.forEach(al => {
                        tagsDiv.appendChild(createTag(al, alergenosDict));
                    });
                } else {
                    const span = document.createElement('span');
                    span.className = 'empty-tags';
                    span.textContent = 'Sin alérgenos marcados';
                    tagsDiv.appendChild(span);
                }

                const priceDiv = document.createElement('div');
                priceDiv.className = 'item-price';
                priceDiv.textContent = plato.precio || '-';

                row.appendChild(nameDiv);
                row.appendChild(descDiv);
                row.appendChild(tagsDiv);
                row.appendChild(priceDiv);

                itemsContainer.appendChild(row);
            });

            group.appendChild(itemsContainer);
            listContainer.appendChild(group);
        });
    }

    function setupScrollSpy() {
        const links = document.querySelectorAll('.nav-link');
        const sections = document.querySelectorAll('.category-group');

        window.addEventListener('scroll', () => {
            let current = '';
            sections.forEach(section => {
                const sectionTop = section.offsetTop;
                if (window.scrollY >= sectionTop - 120) {
                    current = section.getAttribute('id');
                }
            });

            links.forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('href') === `#${current}`) {
                    link.classList.add('active');
                }
            });
        });
    }
});
