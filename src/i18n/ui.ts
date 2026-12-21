import { projectsI18nDict, projectsI18nEnDict } from "../data/index.data";

export const languages = {
  en: 'English',
  es: 'Español',
};

export type Lang = keyof typeof languages;

export const defaultLang: Lang = 'es';

const initDate = new Date(2020, 2, 15);
const nowDate = new Date();
const diffTime = nowDate.getTime() - initDate.getTime();
const calculatedYoe = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 365.25));
const yoe = Math.max(5, calculatedYoe);

export const ui: Record<Lang, any> = {
  "en": {
    "site_title": "Baruch Cerna — Full Stack Web Developer",
    "hero": {
      "technical_details": {
        "automata_status": "Cellular Automata: Active",
        "ruleset_label": "Rule",
        "generation_label": "Gen",
        "live_label": "Live",
        "density_label": "Density",
        "interact_hint": "Click anywhere on the canvas to seed a structure.",
        "play": "Play",
        "pause": "Pause",
        "step": "Step",
        "reseed": "Reseed",
        "rules": {
          "maze": "Maze",
          "life": "Life",
          "daynight": "Day & Night",
          "seeds": "Seeds"
        }
      },
      "city": "Mexico City",
      "name": "I am Baruch Cerna",
      "title": "Full Stack Web Developer",
      "tagline": "I craft digital experiences that solve complex problems, accelerate businesses, and delight users.",
      "button_contact": "Let's work together",
      "button_projects": "View projects",
      "badge_text": "Simplicity is the ultimate sophistication.",
      "years_experience": `I have over ${yoe} years of experience designing solutions and writing code that delivers measurable value to companies and users.`
    },
    "nav": {
      "link_logic": "About me",
      "link_stack": "Tech stack",
      "link_build": "Projects",
      "link_blog": "Blog",
    },
    "blog": {
      "title": "Writing",
      "subtitle": "Thoughts without a single label. Step in, browse around, and find something worth reading today.",
      "home_cta_title": "I also write over here.",
      "home_cta_desc": "An open shelf to wander through — you never know what might be worth reading today.",
      "home_cta_button": "Browse writing",
      "empty": "Nothing published just yet. Check back soon — there is always something in draft.",
      "back_to_blog": "Back to writing",
      "read_more": "Read",
      "published_on": "Published",
      "not_found": "Post not found",
      "not_found_desc": "The entry you are looking for does not exist or has not been published yet.",
      "switch_language": "Leer en Español",
      "fallback_notice": "This entry is not yet available in English. Showing the Spanish version.",
    },
    "logic": {
      "title": "A simple solution is the most elegant",
      "paragraph_1": "I started programming at 16, discovering that I could bring ideas to life with just a few lines of code. Since then, I have never stopped building, learning, and pushing the boundaries of what is possible on the web.",
      "paragraph_2": `With over ${yoe} years of experience, I architect and build robust, scalable digital systems for modern businesses. From high-converting websites to mission-critical enterprise platforms, I focus on performance, clarity, and lasting impact.`,
      "analysis_trait": "Analysis",
      "analysis_description": "Research & Technical Diagnosis",
      "synthesis_trait": "Synthesis",
      "synthesis_description": "Scalable Systems Architecture",
      "trait_1": "Analytical",
      "trait_2": "Minimalist",
      "trait_3": "Autodidact",
      "timeline_title": `${yoe}+ years engineering digital solutions`,
      "timeline_1_date": "Mar 2020 – Nov 2020",
      "timeline_1_title": "Full Stack Developer at Adjudik (formerly Maison Maya)",
      "timeline_1_desc": "Built a custom inventory and client management platform for the real estate sector, streamlining internal workflows through tailored automation.",
      "timeline_2_date": "Nov 2020 – Present",
      "timeline_2_title": "Co-founder & Lead Web Developer at ZÖKU",
      "timeline_2_desc": "Co-founded a specialized bank foreclosure platform. Designed the interactive property catalog, implemented technical SEO, and engineered a fast, intuitive interface.",
      "timeline_3_date": "Sep 2022 – Present",
      "timeline_3_title": "Senior Full Stack Developer at Artificial Dynamics",
      "timeline_3_desc": "Engineering high-performance B2B web platforms (formerly Go-Sharp). Optimized geospatial logistics visualizations and large-scale data pipelines for enterprise clients like Nestlé, Sony, and Sigma.",
      "timeline_4_date": "Present",
      "timeline_4_title": "Independent Full Stack Consultant",
      "timeline_4_desc": "Partnering with companies to transform complex business requirements into fast, reliable, and refined digital products."
    },
    "stack": {
      "title": "Clean architecture and strategic execution",
      "subtitle": "Core technologies I use to design, build, and scale modern web applications.",
      "groups": [
        {
          "title": "Interfaces & Frontend",
          "desc": "Fast, accessible web interfaces with disciplined typography, responsive layout systems, and purposeful motion.",
          "items": ["Astro", "React", "Angular", "TypeScript", "Tailwind CSS", "GSAP"]
        },
        {
          "title": "APIs, Backend & Edge",
          "desc": "Resilient services designed for real-world traffic, low latency, and clean maintainability from API to deployment.",
          "items": ["Node.js", "Python", "Django", "Cloudflare Workers", "REST APIs"]
        },
        {
          "title": "Data & Content Systems",
          "desc": "Structured relational and document stores paired with tailored editorial workflows and technical SEO.",
          "items": ["PostgreSQL", "D1 / SQLite", "MongoDB", "EmDash CMS", "R2 Storage"]
        }
      ]
    },
    "projects": {
      "title": "Results-driven digital products",
      "subtitle": "Each project is a concrete business solution built with clean code, thoughtful design, and strategic focus.",
      ...projectsI18nEnDict
    },
    "contact": {
      "location_note": "Based in Mexico City · Available for select projects & consulting.",
      "privacy_label": "Privacy Notice",
      "privacy_href": "/en/privacy"
    },
    "footer": {
      "cta_question": "Have a project in mind?",
      "cta_action": "Share a quick note about your idea and how to reach you. I reply directly.",
      "button_contact": "Get in touch",
      "copyright_prefix": "Built with",
      "copyright_suffix": "and Astro by Baruch Cerna"
    }
  },
  "es": {
    "site_title": "Baruch Cerna — Desarrollador Web Full Stack",
    "hero": {
      "technical_details": {
        "automata_status": "Autómata Celular: Activo",
        "ruleset_label": "Regla",
        "generation_label": "Gen",
        "live_label": "Vivas",
        "density_label": "Densidad",
        "interact_hint": "Haz clic en el lienzo para sembrar una estructura.",
        "play": "Reanudar",
        "pause": "Pausar",
        "step": "Paso",
        "reseed": "Sembrar",
        "rules": {
          "maze": "Laberinto",
          "life": "Vida",
          "daynight": "Día y Noche",
          "seeds": "Semillas"
        }
      },
      "city": "Ciudad de México",
      "name": "Soy Baruch Cerna",
      "title": "Desarrollador Web Full Stack",
      "tagline": "Desarrollo experiencias digitales que resuelven problemas complejos, impulsan negocios y cautivan a los usuarios.",
      "button_contact": "Trabajemos juntos",
      "button_projects": "Ver proyectos",
      "badge_text": "Una solución simple es la más elegante.",
      "years_experience": `Tengo más de ${yoe} años de experiencia diseñando soluciones y escribiendo código que aporta valor real a las empresas y a los usuarios.`
    },
    "nav": {
      "link_logic": "Sobre mí",
      "link_stack": "Tecnologías",
      "link_build": "Proyectos",
      "link_blog": "Blog",
    },
    "blog": {
      "title": "Escritos",
      "subtitle": "Ideas sin una sola etiqueta. Entra, curiosea y encuentra algo que valga la pena leer hoy.",
      "home_cta_title": "También escribo por aquí.",
      "home_cta_desc": "Un espacio abierto para curiosear — nunca sabes qué lectura te puede sorprender hoy.",
      "home_cta_button": "Explorar lecturas",
      "empty": "Aún no hay textos publicados. Vuelve pronto — siempre hay algo en borrador.",
      "back_to_blog": "Volver a escritos",
      "read_more": "Leer",
      "published_on": "Publicado",
      "not_found": "Artículo no encontrado",
      "not_found_desc": "El texto que buscas no existe o aún no ha sido publicado.",
      "switch_language": "Read in English",
      "fallback_notice": "Este texto aún no está disponible en español. Mostrando la versión en inglés.",
    },
    "logic": {
      "title": "Una solución simple es la más elegante",
      "paragraph_1": "Empecé a programar a los 16 años, cuando descubrí que podía dar vida a mis ideas con unas cuantas líneas de código. Desde entonces, no he dejado de construir, aprender y desafiar los límites de lo posible.",
      "paragraph_2": `Con más de ${yoe} años de experiencia, diseño y desarrollo sistemas digitales robustos y escalables. Ya sea un sitio web de alto impacto o una plataforma empresarial a medida, me enfoco en el rendimiento, la claridad técnica y el éxito del proyecto.`,
      "analysis_trait": "Análisis",
      "analysis_description": "Investigación y Diagnóstico Técnico",
      "synthesis_trait": "Síntesis",
      "synthesis_description": "Arquitectura y Diseño de Sistemas",
      "trait_1": "Analítico",
      "trait_2": "Minimalista",
      "trait_3": "Autodidacta",
      "timeline_title": `Más de ${yoe} años creando soluciones digitales`,
      "timeline_1_date": "Mar 2020 – Nov 2020",
      "timeline_1_title": "Desarrollador Full Stack en Adjudik (antes Maison Maya)",
      "timeline_1_desc": "Desarrollé un sistema a medida para gestionar inventario y clientes en el sector inmobiliario, optimizando la operación mediante automatización personalizada.",
      "timeline_2_date": "Nov 2020 – Presente",
      "timeline_2_title": "Cofundador y Desarrollador Web en ZÖKU",
      "timeline_2_desc": "Cofundé esta plataforma especializada en remates bancarios. Diseñé el catálogo interactivo, implementé SEO técnico y optimicé la interfaz para ofrecer una experiencia ágil e intuitiva.",
      "timeline_3_date": "Sep 2022 – Presente",
      "timeline_3_title": "Desarrollador Full Stack Senior en Artificial Dynamics",
      "timeline_3_desc": "Desarrollo herramientas B2B de alto rendimiento (antes Go-Sharp). Optimizamos visualizaciones logísticas y aceleramos la carga de datos para empresas como Nestlé, Sony y Sigma Alimentos.",
      "timeline_4_date": "Presente",
      "timeline_4_title": "Consultor y Desarrollador Web Independiente",
      "timeline_4_desc": "Desde sitios web de alto rendimiento hasta sistemas empresariales hechos a medida, transformo ideas complejas en plataformas digitales rápidas, sólidas y elegantes."
    },
    "stack": {
      "title": "Código elegante y visión estratégica",
      "subtitle": "Tecnologías principales con las que diseño, construyo y escalo aplicaciones web modernas.",
      "groups": [
        {
          "title": "Interfaces y Frontend",
          "desc": "Interfaces web rápidas y accesibles con tipografía cuidada, diseño responsivo y movimiento con propósito.",
          "items": ["Astro", "React", "Angular", "TypeScript", "Tailwind CSS", "GSAP"]
        },
        {
          "title": "APIs, Backend y Edge",
          "desc": "Servicios resilientes pensados para tráfico real, baja latencia y mantenimiento limpio de punta a punta.",
          "items": ["Node.js", "Python", "Django", "Cloudflare Workers", "APIs REST"]
        },
        {
          "title": "Datos y Sistemas de Contenido",
          "desc": "Bases relacionales y documentales combinadas con flujos editoriales a medida y SEO técnico.",
          "items": ["PostgreSQL", "D1 / SQLite", "MongoDB", "EmDash CMS", "R2 Storage"]
        }
      ]
    },
    "projects": {
      "title": "Productos digitales orientados a resultados",
      "subtitle": "Cada proyecto es una solución concreta, construida con arquitectura limpia y enfoque estratégico.",
      ...projectsI18nDict,
    },
    "contact": {
      "location_note": "Desde Ciudad de México · Disponible para proyectos y consultoría.",
      "privacy_label": "Aviso de Privacidad",
      "privacy_href": "/privacidad"
    },
    "footer": {
      "cta_question": "¿Tienes un proyecto en mente?",
      "cta_action": "Déjame una breve idea y tu medio de contacto. Te respondo directamente.",
      "button_contact": "Contáctame",
      "copyright_prefix": "Hecho con",
      "copyright_suffix": "y Astro por Baruch Cerna"
    }
  }
} as const;
