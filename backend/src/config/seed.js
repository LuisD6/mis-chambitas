require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./db');

async function seed() {
  const client = await pool.connect();
  try {
    console.log('🌱 Iniciando carga de datos iniciales...');
    await client.query('BEGIN');

    console.log('🌱 Limpiando tablas existentes...');
    await client.query('TRUNCATE TABLE favorites, reviews, applications, jobs, evidences, client_profiles, worker_profiles, users, categories RESTART IDENTITY CASCADE;');

    console.log('🌱 Insertando categorías...');
    await client.query(`
      INSERT INTO categories (nombre, icono, descripcion) VALUES
        ('Albañilería', '🧱', 'Trabajos de construcción, muros y concreto'),
        ('Plomería', '🔧', 'Instalación y reparación de tuberías y fugas'),
        ('Electricidad', '⚡', 'Instalaciones eléctricas y reparaciones de cortocircuito'),
        ('Loseta', '🪟', 'Colocación de piso, azulejo y recubrimientos'),
        ('Pintura', '🎨', 'Pintura de interiores, exteriores y acabados'),
        ('Carpintería', '🪵', 'Muebles a la medida, puertas y reparaciones en madera'),
        ('Herrería', '🔩', 'Puertas de fierro, protectores y soldadura en general'),
        ('Impermeabilización', '🏠', 'Protección contra lluvias y humedad en techos')
    `);

    const hash = await bcrypt.hash('Test1234!', 10);

    console.log('🌱 Creando 10 clientes de ejemplo...');
    const clientsData = [
      { nombre: 'Carlos Méndez', email: 'carlos@test.com', telefono: '7571000001', colonia: 'Centro', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150' },
      { nombre: 'Laura Sánchez', email: 'laura@test.com', telefono: '7571000002', colonia: 'San Francisco', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150' },
      { nombre: 'Roberto Díaz', email: 'roberto@test.com', telefono: '7571000003', colonia: 'El Alto', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150' },
      { nombre: 'Elena Ruiz', email: 'elena@test.com', telefono: '7571000004', colonia: 'Aviación', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150' },
      { nombre: 'Patricia Mendoza', email: 'patricia@test.com', telefono: '7571000005', colonia: 'Loma Bonita', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150' },
      { nombre: 'Fernando Gómez', email: 'fernando@test.com', telefono: '7571000006', colonia: 'Tepeyac', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150' },
      { nombre: 'Gabriela Ortiz', email: 'gabriela@test.com', telefono: '7571000007', colonia: 'Contadero', avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150' },
      { nombre: 'Alejandro Silva', email: 'alejandro@test.com', telefono: '7571000008', colonia: 'Centro', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150' },
      { nombre: 'Mónica Estrada', email: 'monica@test.com', telefono: '7571000009', colonia: 'San Antonio', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150' },
      { nombre: 'David Vargas', email: 'david@test.com', telefono: '7571000010', colonia: 'Chapa', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150' }
    ];

    const clientIds = {};
    for (const c of clientsData) {
      const res = await client.query(`
        INSERT INTO users (nombre, email, password_hash, rol, telefono, avatar_url, verificado)
        VALUES ($1, $2, $3, 'cliente', $4, $5, true)
        RETURNING id
      `, [c.nombre, c.email, hash, c.telefono, c.avatar]);
      const cid = res.rows[0].id;
      clientIds[c.email] = cid;

      await client.query(`
        INSERT INTO client_profiles (user_id, colonia, trabajos_publicados, tasa_finalizacion, trabajadores_contratados, calificacion_promedio, total_resenas)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        cid,
        c.colonia,
        Math.floor(Math.random() * 8) + 3,
        90 + Math.floor(Math.random() * 10),
        Math.floor(Math.random() * 4) + 2,
        (4.4 + Math.random() * 0.6).toFixed(2),
        Math.floor(Math.random() * 10) + 3
      ]);
    }

    console.log('🌱 Creando 24 trabajadores de ejemplo (3 por categoría)...');
    const workersData = [
      // ELECTRICIDAD
      {
        nombre: 'Juan Pérez',
        email: 'juan@test.com',
        telefono: '7572000001',
        avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150',
        categoria: 'Electricidad',
        especialidades: ['Cableado Residencial', 'Instalación de Lámparas', 'Cortocircuitos', 'Tableros de Carga'],
        descripcion: 'Electricista certificado con 8 años de experiencia. Trabajo limpio, rápido y puntual en todo Tlapa. Especialista en seguridad eléctrica residencial.',
        colonia: 'Centro',
        precio_visita: 150,
        precio_hora: 200,
        anios: 8
      },
      {
        nombre: 'Tomás Herrera',
        email: 'tomas@test.com',
        telefono: '7572000002',
        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
        categoria: 'Electricidad',
        especialidades: ['Aire Acondicionado', 'Instalación de Ventiladores', 'Acometidas CFE'],
        descripcion: 'Técnico electricista y de refrigeración comercial/residencial. Garantía en todos mis servicios.',
        colonia: 'Loma Bonita',
        precio_visita: 200,
        precio_hora: 250,
        anios: 6
      },
      {
        nombre: 'Sergio Díaz',
        email: 'sergio@test.com',
        telefono: '7572000003',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        categoria: 'Electricidad',
        especialidades: ['Iluminación LED', 'Porteros Eléctricos', 'Mantenimiento Preventivo'],
        descripcion: 'Soluciones eléctricas modernas y sistemas inteligentes para tu hogar. Honestidad y servicio.',
        colonia: 'San Antonio',
        precio_visita: 130,
        precio_hora: 180,
        anios: 5
      },
      // PLOMERÍA
      {
        nombre: 'Pedro Gómez',
        email: 'pedro@test.com',
        telefono: '7572000004',
        avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
        categoria: 'Plomería',
        especialidades: ['Destape de Drenaje', 'Fugas de Agua', 'Instalación de Tinacos', 'Bombas de Agua'],
        descripcion: 'Servicio profesional de fontanería y plomería en general las 24 horas. Reparación urgente de tuberías rotas o goteras.',
        colonia: 'San Francisco',
        precio_visita: 180,
        precio_hora: 220,
        anios: 12
      },
      {
        nombre: 'Raúl Medina',
        email: 'raul@test.com',
        telefono: '7572000005',
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
        categoria: 'Plomería',
        especialidades: ['Boilers de Gas y Solares', 'Instalación de Sanitarios', 'Grifería'],
        descripcion: 'Especialista en calentadores solares y boilers de paso. Reparaciones rápidas con refacciones originales.',
        colonia: 'Aviación',
        precio_visita: 160,
        precio_hora: 200,
        anios: 10
      },
      {
        nombre: 'Ignacio Santos',
        email: 'ignacio@test.com',
        telefono: '7572000006',
        avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
        categoria: 'Plomería',
        especialidades: ['Tubería de Cobre y CPVC', 'Filtraciones', 'Lavado de Cisternas'],
        descripcion: 'Plomero confiable y limpio. Localización de fugas ocultas sin romper de más.',
        colonia: 'El Alto',
        precio_visita: 150,
        precio_hora: 190,
        anios: 7
      },
      // PINTURA
      {
        nombre: 'María Rodríguez',
        email: 'maria@test.com',
        telefono: '7572000007',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
        categoria: 'Pintura',
        especialidades: ['Pintura Vinílica', 'Texturizado', 'Barniz en Madera', 'Resanado de Muros'],
        descripcion: 'Pintura profesional para interiores y exteriores. Detallado de primera calidad con acabados finos e impermeabilizantes.',
        colonia: 'El Alto',
        precio_visita: 100,
        precio_hora: 150,
        anios: 6
      },
      {
        nombre: 'Javier Morales',
        email: 'javier@test.com',
        telefono: '7572000008',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        categoria: 'Pintura',
        especialidades: ['Pintura Epóxica', 'Líneas de Tránsito', 'Efectos Decorativos'],
        descripcion: 'Aplicación de pinturas industriales, epóxicas para pisos y decorativas de alta gama. Presupuesto sin compromiso.',
        colonia: 'Centro',
        precio_visita: 120,
        precio_hora: 170,
        anios: 9
      },
      {
        nombre: 'Diana Benítez',
        email: 'diana@test.com',
        telefono: '7572000009',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        categoria: 'Pintura',
        especialidades: ['Pintado de Herrería', 'Fachadas de Altura', 'Papel Tapiz'],
        descripcion: 'Servicio detallado de pintura residencial y comercial. Limpieza absoluta después del trabajo.',
        colonia: 'San Francisco',
        precio_visita: 110,
        precio_hora: 160,
        anios: 4
      },
      // ALBAÑILERÍA
      {
        nombre: 'José Hernández',
        email: 'jose@test.com',
        telefono: '7572000010',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        categoria: 'Albañilería',
        especialidades: ['Pegado de Block', 'Colado de Losas', 'Aplanados', 'Cimentación'],
        descripcion: 'Maestro de obra con amplia cuadrilla para todo tipo de ampliaciones, casas completas y construcción pesada.',
        colonia: 'Contadero',
        precio_visita: 200,
        precio_hora: 300,
        anios: 15
      },
      {
        nombre: 'Martín Gómez',
        email: 'martin@test.com',
        telefono: '7572000011',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
        categoria: 'Albañilería',
        especialidades: ['Yeso y Acabados', 'Escaleras de Concreto', 'Muros Llorones'],
        descripcion: 'Especialista en acabados finos de yeso, mortero y detalles arquitectónicos en concreto. Calidad garantizada.',
        colonia: 'Tepeyac',
        precio_visita: 180,
        precio_hora: 250,
        anios: 11
      },
      {
        nombre: 'Pedro Cruz',
        email: 'pedro.cruz@test.com',
        telefono: '7572000012',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        categoria: 'Albañilería',
        especialidades: ['Demoliciones', 'Bardas y Fachadas', 'Nivelación de Pisos'],
        descripcion: 'Trabajo rápido y resistente. Desde levantar una barda sencilla hasta proyectos comerciales grandes.',
        colonia: 'Centro',
        precio_visita: 150,
        precio_hora: 220,
        anios: 8
      },
      // CARPINTERÍA
      {
        nombre: 'Ana Martínez',
        email: 'ana@test.com',
        telefono: '7572000013',
        avatar: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=150',
        categoria: 'Carpintería',
        especialidades: ['Muebles de Cocina', 'Puertas de Madera', 'Restauración', 'Muebles de Melamina'],
        descripcion: 'Carpintera y ebanista profesional. Diseños modernos a la medida en madera de pino, caoba y melamina.',
        colonia: 'Loma Bonita',
        precio_visita: 200,
        precio_hora: 250,
        anios: 10
      },
      {
        nombre: 'Ricardo Ortega',
        email: 'ricardo@test.com',
        telefono: '7572000014',
        avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
        categoria: 'Carpintería',
        especialidades: ['Clósets a la Medida', 'Repisas y Libreros', 'Lijado y Barnizado'],
        descripcion: 'Fabricación de clósets empotrados y optimización de espacios en habitaciones. Excelente calidad en terminados.',
        colonia: 'Tepeyac',
        precio_visita: 180,
        precio_hora: 240,
        anios: 8
      },
      {
        nombre: 'Manuel Vargas',
        email: 'manuel@test.com',
        telefono: '7572000015',
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
        categoria: 'Carpintería',
        especialidades: ['Estructuras de Madera', 'Pérgolas', 'Reparación de Sillas'],
        descripcion: 'Carpintería rústica y residencial. Techos de madera, pérgolas para jardín y reparación de muebles antiguos.',
        colonia: 'Aviación',
        precio_visita: 150,
        precio_hora: 220,
        anios: 13
      },
      // LOSETA
      {
        nombre: 'Luis Torres',
        email: 'luis@test.com',
        telefono: '7572000016',
        avatar: 'https://images.unsplash.com/photo-1499996860823-5214fcc65f8f?w=150',
        categoria: 'Loseta',
        especialidades: ['Piso Porcelanato', 'Azulejo para Baño', 'Piedra Decorativa', 'Zoclo'],
        descripcion: 'Especialista en acabados de lujo, instalación de pisos cerámicos y porcelanatos de gran formato. Alineación perfecta.',
        colonia: 'San Antonio',
        precio_visita: 150,
        precio_hora: 200,
        anios: 7
      },
      {
        nombre: 'Héctor Romero',
        email: 'hector@test.com',
        telefono: '7572000017',
        avatar: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=150',
        categoria: 'Loseta',
        especialidades: ['Mosaico Veneciano', 'Loseta en Cocinas', 'Piso Laminado'],
        descripcion: 'Colocación precisa de azulejo y mosaico en albercas, baños y cocinas. Más de 10 años instalando acabados.',
        colonia: 'Chapa',
        precio_visita: 170,
        precio_hora: 220,
        anios: 11
      },
      {
        nombre: 'Mateo Aguilar',
        email: 'mateo@test.com',
        telefono: '7572000018',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
        categoria: 'Loseta',
        especialidades: ['Cantera', 'Fachaleta de Piedra', 'Reparación de Losetas rotas'],
        descripcion: 'Recubrimientos en muros de piedra natural y fachaletas decorativas. Trabajo detallado.',
        colonia: 'Contadero',
        precio_visita: 160,
        precio_hora: 210,
        anios: 9
      },
      // HERRERÍA
      {
        nombre: 'Miguel Flores',
        email: 'miguel@test.com',
        telefono: '7572000019',
        avatar: 'https://images.unsplash.com/photo-1488161628813-04466f872be2?w=150',
        categoria: 'Herrería',
        especialidades: ['Puertas Automáticas', 'Protectores de Ventanas', 'Estructuras Metálicas', 'Pasamanos'],
        descripcion: 'Taller de herrería y soldadura. Fabricamos portones modernos, barandales, escaleras de caracol y techados metálicos.',
        colonia: 'Chapa',
        precio_visita: 150,
        precio_hora: 220,
        anios: 9
      },
      {
        nombre: 'Esteban Solano',
        email: 'esteban@test.com',
        telefono: '7572000020',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        categoria: 'Herrería',
        especialidades: ['Mallas y Cercados', 'Techos de Lámina', 'Soldadura a Domicilio'],
        descripcion: 'Soldador a domicilio para reparaciones rápidas de bisagras, rejas y soportes. Instalación de cercos perimetrales.',
        colonia: 'El Alto',
        precio_visita: 130,
        precio_hora: 200,
        anios: 6
      },
      {
        nombre: 'Carlos Ortiz',
        email: 'carlos.ortiz@test.com',
        telefono: '7572000021',
        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
        categoria: 'Herrería',
        especialidades: ['Portones Corredizos', 'Muebles de Fierro y Madera', 'Corte de Metal'],
        descripcion: 'Herrería artística y residencial. Creamos hermosos muebles con combinación de acero y madera. Diseños únicos.',
        colonia: 'Centro',
        precio_visita: 160,
        precio_hora: 230,
        anios: 10
      },
      // IMPERMEABILIZACIÓN
      {
        nombre: 'Sofía Castro',
        email: 'sofia@test.com',
        telefono: '7572000022',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
        categoria: 'Impermeabilización',
        especialidades: ['Manto Preformado', 'Acrílico Fibratado', 'Tratamiento de Grietas', 'Poliuretano Espreado'],
        descripcion: 'Especialista en erradicación de goteras y filtraciones extremas en losas. Presupuestos detallados sin compromiso.',
        colonia: 'Caltitlan',
        precio_visita: 120,
        precio_hora: 180,
        anios: 5
      },
      {
        nombre: 'Antonio Vega',
        email: 'antonio@test.com',
        telefono: '7572000023',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
        categoria: 'Impermeabilización',
        especialidades: ['Impermeabilizante Cementoso', 'Paredes con Salitre', 'Sellado de Ventanería'],
        descripcion: 'Protegemos tu casa del agua y el salitre. Aplicación de recubrimientos especializados para muros con humedad.',
        colonia: 'Loma Bonita',
        precio_visita: 130,
        precio_hora: 190,
        anios: 8
      },
      {
        nombre: 'Andrés Delgado',
        email: 'andres@test.com',
        telefono: '7572000024',
        avatar: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=150',
        categoria: 'Impermeabilización',
        especialidades: ['Impermeabilización de Lámina', 'Resanado de Pretiles', 'Mantenimiento Anual'],
        descripcion: 'Ofrezco mantenimiento de impermeabilización con materiales de alta calidad de 5, 7 y 10 años de garantía.',
        colonia: 'Aviación',
        precio_visita: 110,
        precio_hora: 170,
        anios: 7
      }
    ];

    const workerIds = {};
    const workerProfileIds = {};
    for (const w of workersData) {
      const res = await client.query(`
        INSERT INTO users (nombre, email, password_hash, rol, telefono, avatar_url, verificado)
        VALUES ($1, $2, $3, 'trabajador', $4, $5, true)
        RETURNING id
      `, [w.nombre, w.email, hash, w.telefono, w.avatar]);
      const wid = res.rows[0].id;
      workerIds[w.email] = wid;

      const wpRes = await client.query(`
        INSERT INTO worker_profiles (
          user_id, categoria, especialidades, descripcion,
          municipio, colonia, radio_km, disponible,
          precio_visita, precio_hora, nivel_verificacion,
          anios_experiencia, trabajos_completados, calificacion_promedio, total_resenas
        ) VALUES ($1, $2, $3, $4, 'Tlapa de Comonfort', $5, 30, true, $6, $7, 'verificado', $8, $9, $10, $11)
        RETURNING id
      `, [
        wid,
        w.categoria,
        w.especialidades,
        w.descripcion,
        w.colonia,
        w.precio_visita,
        w.precio_hora,
        w.anios,
        Math.floor(Math.random() * 20) + 12,
        (4.4 + Math.random() * 0.6).toFixed(2),
        Math.floor(Math.random() * 12) + 6
      ]);
      workerProfileIds[w.email] = wpRes.rows[0].id;
    }

    console.log('🌱 Insertando evidencias de portafolio para todos los trabajadores...');
    const evidenceImages = {
      'Electricidad': 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=500',
      'Plomería': 'https://images.unsplash.com/photo-1581244277943-fe4a9c777189?w=500',
      'Pintura': 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=500',
      'Albañilería': 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?w=500',
      'Carpintería': 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?w=500',
      'Loseta': 'https://images.unsplash.com/photo-1502005229762-fc1b2381f083?w=500',
      'Herrería': 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=500',
      'Impermeabilización': 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=500'
    };

    for (const w of workersData) {
      const wpId = workerProfileIds[w.email];
      await client.query(`
        INSERT INTO evidences (worker_id, titulo, descripcion, imagen_url, categoria)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        wpId,
        `Proyecto terminado de ${w.categoria}`,
        `Instalación y acabados de primera calidad realizados en la zona de ${w.colonia}. Cliente satisfecho con la velocidad de ejecución y los detalles.`,
        evidenceImages[w.categoria] || 'https://images.unsplash.com/photo-1581094288338-2314dddb7ecc?w=500',
        w.categoria
      ]);
    }

    console.log('🌱 Insertando chambas (jobs) en la base de datos...');
    const jobsData = [
      { email: 'carlos@test.com', titulo: 'Instalación de centro de carga eléctrico', desc: 'Necesito instalar un centro de carga y acometida eléctrica para 8 pastillas termomagnéticas. Tengo todo el cable y caja comprados, requiero mano de obra.', cat: 'Electricidad', col: 'Centro', min: 1200, max: 2500, np: 'moderado', urg: 'urgente', est: 'activa' },
      { email: 'carlos@test.com', titulo: 'Reparar fuga en lavabo de baño', desc: 'El lavabo del baño principal gotea bastante por la parte inferior, requiere cambio de empaques o quizás de la llave mezcladora completa.', cat: 'Plomería', col: 'San Francisco', min: 300, max: 600, np: 'economico', urg: 'esta_semana', est: 'activa' },
      { email: 'laura@test.com', titulo: 'Pintura exterior fachada de 2 niveles', desc: 'Se requiere pintar la fachada completa de una casa de dos pisos. Yo pongo la pintura, requiero andamios y mano de obra profesional para detallar.', cat: 'Pintura', col: 'Centro', min: 3000, max: 6000, np: 'moderado', urg: 'programada', est: 'activa' },
      { email: 'laura@test.com', titulo: 'Colocar piso cerámico en sala comedor', desc: 'Son aprox 35 metros cuadrados de loseta cerámica 60x60 en planta baja. Ya tengo el adhesivo y la loseta listos para instalar.', cat: 'Loseta', col: 'San Francisco', min: 2500, max: 5000, np: 'moderado', urg: 'esta_semana', est: 'activa' },
      { email: 'roberto@test.com', titulo: 'Librero empotrado en madera de pino', desc: 'Diseño sencillo de librero a la pared con 5 repisas reforzadas, medidas 2m de alto por 1.5m de ancho, con acabado de barniz brillante.', cat: 'Carpintería', col: 'El Alto', min: 4000, max: 8000, np: 'abierto', urg: 'programada', est: 'activa' },
      { email: 'elena@test.com', titulo: 'Construcción de barda perimetral', desc: 'Barda de tabique rojo de 12 metros de largo por 2 metros de alto. Requiere excavación básica y zapata corrida para cimientos.', cat: 'Albañilería', col: 'Aviación', min: 10000, max: 20000, np: 'abierto', urg: 'esta_semana', est: 'activa' },
      { email: 'elena@test.com', titulo: 'Protecciones de acero para ventanas', desc: 'Fabricación e instalación de rejas sencillas de fierro cuadrado de 1/2 pulgada para tres ventanas de tamaño residencial común.', cat: 'Herrería', col: 'Aviación', min: 2000, max: 4000, np: 'moderado', urg: 'esta_semana', est: 'en_proceso' },
      { email: 'patricia@test.com', titulo: 'Impermeabilización de techo plano', desc: 'Requiere retirar impermeabilizante viejo en mal estado en una superficie de aprox 80 metros cuadrados y colocar impermeabilizante acrílico de 5 años.', cat: 'Impermeabilización', col: 'Loma Bonita', min: 4000, max: 7000, np: 'moderado', urg: 'urgente', est: 'activa' },
      { email: 'fernando@test.com', titulo: 'Instalación de ventiladores de techo', desc: 'Tengo 3 ventiladores de techo nuevos marca Hunter para instalar en las recámaras y sala. Se requiere cablear un tramo corto en la losa.', cat: 'Electricidad', col: 'Tepeyac', min: 800, max: 1500, np: 'economico', urg: 'esta_semana', est: 'activa' },
      { email: 'gabriela@test.com', titulo: 'Instalación de calentador solar', desc: 'Compré un calentador solar de 12 tubos por gravedad. Requiere subirlo a la azotea, armarlo y conectarlo al tinaco y red de agua caliente.', cat: 'Plomería', col: 'Contadero', min: 1200, max: 2000, np: 'moderado', urg: 'esta_semana', est: 'activa' },
      { email: 'alejandro@test.com', titulo: 'Remodelación de baño completo', desc: 'Quitar azulejo viejo y colocar loseta nueva en muros y piso de un baño mediano. También cambiar taza de baño y lavabo.', cat: 'Loseta', col: 'Centro', min: 8000, max: 15000, np: 'abierto', urg: 'programada', est: 'activa' },
      { email: 'monica@test.com', titulo: 'Fabricación de portón corredizo', desc: 'Portón metálico moderno de 3 metros de ancho por 2.2 metros de alto, con puerta peatonal integrada, acabado en pintura color chocolate.', cat: 'Herrería', col: 'San Antonio', min: 9000, max: 15000, np: 'abierto', urg: 'programada', est: 'activa' },
      { email: 'david@test.com', titulo: 'Construcción de asador exterior', desc: 'Construir asador con ladrillo refractario, barra de preparación pequeña y tarja en el patio trasero.', cat: 'Albañilería', col: 'Chapa', min: 5000, max: 10000, np: 'moderado', urg: 'programada', est: 'activa' },
      { email: 'david@test.com', titulo: 'Goteras severas en techo de lámina', desc: 'Techo de lámina de asbesto en bodega pequeña gotea en las uniones. Se requiere sellado y tratamiento de tornillería.', cat: 'Impermeabilización', col: 'Chapa', min: 1000, max: 2500, np: 'economico', urg: 'urgente', est: 'activa' }
    ];

    const jobIds = [];
    for (const j of jobsData) {
      const cid = clientIds[j.email];
      const res = await client.query(`
        INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, presupuesto_min, presupuesto_max, nivel_precio, urgencia, estado)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING id
      `, [cid, j.titulo, j.desc, j.cat, j.col, j.min, j.max, j.np, j.urg, j.est]);
      jobIds.push(res.rows[0].id);
    }

    console.log('🌱 Creando postulaciones (applications) de ejemplo...');
    // Postulaciones a "Instalación de centro de carga eléctrico" (jobIds[0] - Electricidad)
    await client.query(`
      INSERT INTO applications (job_id, worker_id, precio, tiempo_est, mensaje, estado)
      VALUES 
        ($1, $2, 1900, '1 día', 'Hola Carlos, con gusto te ayudo con la instalación del centro de carga. Cuento con herramientas y equipo de seguridad para dejar un trabajo impecable y seguro.', 'pendiente'),
        ($1, $3, 2200, '2 días', 'Buenas tardes, tengo disponibilidad esta semana. Hago acometidas y centros de carga con balanceo de fases.', 'pendiente')
    `, [jobIds[0], workerIds['juan@test.com'], workerIds['tomas@test.com']]);

    // Postulaciones a "Reparar fuga en lavabo de baño" (jobIds[1] - Plomería)
    await client.query(`
      INSERT INTO applications (job_id, worker_id, precio, tiempo_est, mensaje, estado)
      VALUES 
        ($1, $2, 400, '3 horas', 'Hola Carlos, puedo pasar hoy mismo a revisar la fuga y cambiar los empaques de tu lavabo. Trabajo garantizado.', 'pendiente'),
        ($1, $3, 500, '2 horas', 'Tengo refacciones y herramientas listas para cambiar la llave mezcladora si es necesario. Quedo a tus órdenes.', 'pendiente')
    `, [jobIds[1], workerIds['pedro@test.com'], workerIds['ignacio@test.com']]);

    // Postulaciones a "Pintura exterior fachada" (jobIds[2] - Pintura)
    await client.query(`
      INSERT INTO applications (job_id, worker_id, precio, tiempo_est, mensaje, estado)
      VALUES 
        ($1, $2, 4500, '4 días', 'Hola Laura, somos una cuadrilla de dos pintores. Llevamos andamios propios y realizamos resanado previo de fisuras para que la pintura dure.', 'pendiente')
    `, [jobIds[2], workerIds['maria@test.com']]);

    // Postulaciones a "Colocar piso cerámico" (jobIds[3] - Loseta)
    await client.query(`
      INSERT INTO applications (job_id, worker_id, precio, tiempo_est, mensaje, estado)
      VALUES 
        ($1, $2, 3800, '3 días', 'Hola Laura, cobro por metro cuadrado e incluyo la colocación de zoclo. Trabajo con separadores autonivelantes para un acabado de lujo.', 'pendiente'),
        ($1, $3, 4200, '2 días', 'Hola, tengo amplia experiencia en pisos rectificados y de gran formato. Puedo empezar el lunes.', 'pendiente')
    `, [jobIds[3], workerIds['luis@test.com'], workerIds['hector@test.com']]);

    // Postulaciones a "Goteras severas en techo de lámina" (jobIds[13] - Impermeabilización)
    await client.query(`
      INSERT INTO applications (job_id, worker_id, precio, tiempo_est, mensaje, estado)
      VALUES 
        ($1, $2, 1800, '1 día', 'Hola David, puedo aplicar sellador de poliuretano y cinta asfáltica tapagoteras de alta duración en las uniones de tus láminas hoy mismo.', 'pendiente')
    `, [jobIds[13], workerIds['sofia@test.com']]);

    console.log('🌱 Creando un historial de reseñas bidireccionales y finalizadas...');
    // Para las reseñas necesitamos trabajos completados
    // Trabajo Completado 1: Electricidad (Carlos Méndez contrató a Juan Pérez)
    const jc1 = await client.query(`
      INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, presupuesto_min, presupuesto_max, nivel_precio, urgencia, estado)
      VALUES ($1, 'Instalación de reflectores LED exteriores', 'Instalar 4 reflectores de 50W en patio y frente de la casa.', 'Electricidad', 'Centro', 600, 1200, 'economico', 'esta_semana', 'finalizada')
      RETURNING id
    `, [clientIds['carlos@test.com']]);
    
    await client.query(`
      INSERT INTO reviews (job_id, autor_id, receptor_id, calificacion, comentario, respuesta)
      VALUES ($1, $2, $3, 5, 'Excelente trabajo de Juan. Fue muy ordenado, llegó a la hora y resolvió todo rápido.', 'Muchas gracias Carlos, fue un placer apoyarte con tu iluminación exterior. Quedo a tus órdenes.')
    `, [jc1.rows[0].id, clientIds['carlos@test.com'], workerIds['juan@test.com']]);

    // Trabajo Completado 2: Plomería (Laura Sánchez contrató a Pedro Gómez)
    const jc2 = await client.query(`
      INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, presupuesto_min, presupuesto_max, nivel_precio, urgencia, estado)
      VALUES ($1, 'Instalación de tarja de cocina y mezcladora', 'Se requiere conectar y fijar tarja doble en cocina nueva.', 'Plomería', 'San Francisco', 800, 1500, 'moderado', 'esta_semana', 'finalizada')
      RETURNING id
    `, [clientIds['laura@test.com']]);

    await client.query(`
      INSERT INTO reviews (job_id, autor_id, receptor_id, calificacion, comentario, respuesta)
      VALUES ($1, $2, $3, 5, 'Pedro fue muy profesional y limpio en su trabajo. Recomendado 100%.', 'Gracias Laura por la confianza, un gusto haber colaborado en tu cocina.')
    `, [jc2.rows[0].id, clientIds['laura@test.com'], workerIds['pedro@test.com']]);

    // Trabajo Completado 3: Pintura (Roberto Díaz contrató a María Rodríguez)
    const jc3 = await client.query(`
      INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, presupuesto_min, presupuesto_max, nivel_precio, urgencia, estado)
      VALUES ($1, 'Pintado de sala comedor y pasillo', 'Resanar imperfecciones en muros y pintar a 2 manos con colores claros.', 'Pintura', 'El Alto', 1500, 3000, 'moderado', 'esta_semana', 'finalizada')
      RETURNING id
    `, [clientIds['roberto@test.com']]);

    await client.query(`
      INSERT INTO reviews (job_id, autor_id, receptor_id, calificacion, comentario, respuesta)
      VALUES ($1, $2, $3, 4, 'El trabajo quedó muy bonito, aunque tardó un día más de lo planeado. Recomiendo a María.', 'Agradezco su comentario Roberto. Tuvimos un retraso por el secado de la humedad en un muro, pero valió la pena por el acabado. Saludos.')
    `, [jc3.rows[0].id, clientIds['roberto@test.com'], workerIds['maria@test.com']]);

    // Trabajo Completado 4: Carpintería (Elena Ruiz contrató a Ana Martínez)
    const jc4 = await client.query(`
      INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, presupuesto_min, presupuesto_max, nivel_precio, urgencia, estado)
      VALUES ($1, 'Ajuste de 5 puertas interiores de madera', 'Las puertas rozan con el piso por la humedad, requiere cepillado y ajuste de bisagras.', 'Carpintería', 'Aviación', 800, 1600, 'economico', 'esta_semana', 'finalizada')
      RETURNING id
    `, [clientIds['elena@test.com']]);

    await client.query(`
      INSERT INTO reviews (job_id, autor_id, receptor_id, calificacion, comentario, respuesta)
      VALUES ($1, $2, $3, 5, 'Ana es muy hábil y detallista. Las puertas abren y cierran perfecto ahora.', 'Gracias Elena, la madera responde mucho al clima y con el ajuste quedaron listas para años de uso.')
    `, [jc4.rows[0].id, clientIds['elena@test.com'], workerIds['ana@test.com']]);

    // Trabajo Completado 5: Herrería (Patricia Mendoza contrató a Miguel Flores)
    const jc5 = await client.query(`
      INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, presupuesto_min, presupuesto_max, nivel_precio, urgencia, estado)
      VALUES ($1, 'Reparación de bisagras portón principal', 'El portón se colgó y no cierra bien. Requiere soldar nuevas bisagras reforzadas.', 'Herrería', 'Loma Bonita', 500, 1000, 'economico', 'esta_semana', 'finalizada')
      RETURNING id
    `, [clientIds['patricia@test.com']]);

    await client.query(`
      INSERT INTO reviews (job_id, autor_id, receptor_id, calificacion, comentario, respuesta)
      VALUES ($1, $2, $3, 5, 'Miguel trajo su planta de soldar portátil y arregló el portón en menos de una hora. Excelente servicio.', 'Un placer ayudarle, Patricia. Pusimos bisagras tubulares de 1 pulgada para evitar que se vuelva a colgar en el futuro.')
    `, [jc5.rows[0].id, clientIds['patricia@test.com'], workerIds['miguel@test.com']]);

    // Trabajo Completado 6: Impermeabilización (Fernando Gómez contrató a Sofía Castro)
    const jc6 = await client.query(`
      INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, presupuesto_min, presupuesto_max, nivel_precio, urgencia, estado)
      VALUES ($1, 'Sellado de gotera en baño y tragaluz', 'Hay una fisura en la losa que gotea directo al baño cuando llueve fuerte.', 'Impermeabilización', 'Tepeyac', 800, 1500, 'economico', 'esta_semana', 'finalizada')
      RETURNING id
    `, [clientIds['fernando@test.com']]);

    await client.query(`
      INSERT INTO reviews (job_id, autor_id, receptor_id, calificacion, comentario, respuesta)
      VALUES ($1, $2, $3, 5, 'Llovió muy fuerte antier y el baño se mantuvo completamente seco. Excelente impermeabilización del tragaluz.', 'Gracias Fernando, aplicamos sellador híbrido de alta elasticidad para resistir los movimientos térmicos de la losa.')
    `, [jc6.rows[0].id, clientIds['fernando@test.com'], workerIds['sofia@test.com']]);

    // Trabajo Completado 7: Loseta (Gabriela Ortiz contrató a Luis Torres)
    const jc7 = await client.query(`
      INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, presupuesto_min, presupuesto_max, nivel_precio, urgencia, estado)
      VALUES ($1, 'Colocación azulejo cocina', 'Colocar 8 metros de azulejo tipo metro en el salpicadero de la cocina.', 'Loseta', 'Contadero', 1200, 2500, 'moderado', 'esta_semana', 'finalizada')
      RETURNING id
    `, [clientIds['gabriela@test.com']]);

    await client.query(`
      INSERT INTO reviews (job_id, autor_id, receptor_id, calificacion, comentario, respuesta)
      VALUES ($1, $2, $3, 5, 'Luis hizo un diseño hermoso y las juntas quedaron perfectas. Súper profesional.', 'Gracias Gabriela, el azulejo tipo metro resalta muchísimo con la boquilla gris oscuro. ¡Me alegra que te gustara!')
    `, [jc7.rows[0].id, clientIds['gabriela@test.com'], workerIds['luis@test.com']]);

    // Trabajo Completado 8: Albañilería (Alejandro Silva contrató a José Hernández)
    const jc8 = await client.query(`
      INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, presupuesto_min, presupuesto_max, nivel_precio, urgencia, estado)
      VALUES ($1, 'Nivelado y firme de concreto en cochera', 'Preparación de terreno y vaciado de concreto en 20 metros cuadrados para espacio de auto.', 'Albañilería', 'Centro', 4000, 7000, 'moderado', 'esta_semana', 'finalizada')
      RETURNING id
    `, [clientIds['alejandro@test.com']]);

    await client.query(`
      INSERT INTO reviews (job_id, autor_id, receptor_id, calificacion, comentario, respuesta)
      VALUES ($1, $2, $3, 5, 'Don José y su cuadrilla trabajaron durísimo. El concreto quedó perfectamente nivelado y resistente.', 'Gracias Alejandro. Colocamos malla electrosoldada para asegurar que el firme soporte sin problemas el peso del vehículo. Saludos.')
    `, [jc8.rows[0].id, clientIds['alejandro@test.com'], workerIds['jose@test.com']]);

    await client.query('COMMIT');
    console.log('✅ Base de datos recreada y poblada con éxito con 10 clientes, 24 trabajadores, múltiples chambas y reseñas reales.');
    console.log('');
    console.log('👤 Clientes listos (Contraseña general: Test1234!):');
    clientsData.forEach(c => console.log(`   - ${c.email.padEnd(20)} (${c.nombre})`));
    console.log('\n👤 Trabajadores listos (Contraseña general: Test1234!):');
    workersData.forEach(w => console.log(`   - ${w.email.padEnd(20)} (${w.nombre} - ${w.categoria})`));

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error en seed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
