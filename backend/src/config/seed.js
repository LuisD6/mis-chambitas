require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./db');
const { ensureExtraReviews } = require('./seedExtraReviews');

async function runSeed({ closePool = false } = {}) {
  const client = await pool.connect();
  try {
    console.log('🌱 Iniciando carga robusta de datos iniciales (Tlapa de Comonfort)...');
    await client.query('BEGIN');

    console.log('🌱 Limpiando tablas existentes...');
    await client.query(
      'TRUNCATE TABLE user_reports, identity_verifications, favorites, reviews, applications, jobs, evidences, client_profiles, worker_profiles, users, categories RESTART IDENTITY CASCADE;'
    );

    console.log('🌱 Insertando 12 categorías basadas en el estudio de mercado de Tlapa...');
    await client.query(`
      INSERT INTO categories (nombre, icono, descripcion) VALUES
        ('Albañilería', '🧱', 'Trabajos de construcción, muros, losas y concreto'),
        ('Plomería', '🔧', 'Instalación y reparación de tuberías, tinacos y fugas'),
        ('Electricidad', '⚡', 'Instalaciones eléctricas, acometidas y cortocircuitos'),
        ('Loseta', '🪟', 'Colocación de piso, azulejo, porcelanato y recubrimientos'),
        ('Pintura', '🎨', 'Pintura de interiores, fachadas, barniz y acabados'),
        ('Carpintería', '🪵', 'Muebles a la medida, puertas, clósets y madera'),
        ('Herrería', '🔩', 'Portones, protecciones, barandales y soldadura'),
        ('Impermeabilización', '🏠', 'Protección contra lluvias, goteras y salitre en techos'),
        ('Aire Acondicionado y Refrigeración', '❄️', 'Minisplits, mantenimiento, carga de gas y refrigeración'),
        ('Cerrajería', '🔑', 'Apertura de chapas, cambio de cerraduras y llaves a domicilio'),
        ('Tablaroca y Yeso', '📐', 'Muros divisorios ligeros, plafones y acabados en yeso'),
        ('Jardinería y Limpieza', '🌿', 'Poda, deshierbe, limpieza de cisternas y patios')
    `);

    const hash = await bcrypt.hash('Test1234!', 10);

    console.log('🌱 Creando 25 clientes de práctica (incluyendo cuenta real iPhone 17 Pro Max)...');
    const clientsData = [
      // Cuenta principal para iPhone 17 Pro Max
      { nombre: 'José Luis Casarez', email: 'cliente@mischambitas.mx', telefono: '7571152026', colonia: 'Centro', verificado: true, avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150' },
      // Clientes base ERS
      { nombre: 'Carlos Méndez', email: 'carlos@test.com', telefono: '7571000001', colonia: 'Centro', verificado: true, avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150' },
      { nombre: 'Laura Sánchez', email: 'laura@test.com', telefono: '7571000002', colonia: 'San Francisco', verificado: true, avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150' },
      { nombre: 'Roberto Díaz', email: 'roberto@test.com', telefono: '7571000003', colonia: 'El Alto', verificado: true, avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150' },
      { nombre: 'Elena Ruiz', email: 'elena@test.com', telefono: '7571000004', colonia: 'Aviación', verificado: true, avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150' },
      { nombre: 'Patricia Mendoza', email: 'patricia@test.com', telefono: '7571000005', colonia: 'Loma Bonita', verificado: true, avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150' },
      { nombre: 'Fernando Gómez', email: 'fernando@test.com', telefono: '7571000006', colonia: 'El Tepeyac', verificado: true, avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150' },
      { nombre: 'Gabriela Ortiz', email: 'gabriela@test.com', telefono: '7571000007', colonia: 'Contadero', verificado: true, avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150' },
      { nombre: 'Alejandro Silva', email: 'alejandro@test.com', telefono: '7571000008', colonia: 'Centro', verificado: true, avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150' },
      { nombre: 'Mónica Estrada', email: 'monica@test.com', telefono: '7571000009', colonia: 'San Antonio', verificado: true, avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150' },
      { nombre: 'David Vargas', email: 'david@test.com', telefono: '7571000010', colonia: 'Chapa', verificado: true, avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150' },
      // Clientes adicionales en colonias reales de Tlapa
      { nombre: 'Carmen Morales', email: 'carmen@test.com', telefono: '7571000011', colonia: 'Caltitlán', verificado: true, avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150' },
      { nombre: 'Jorge Peñaloza', email: 'jorge.p@test.com', telefono: '7571000012', colonia: 'San Diego', verificado: true, avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150' },
      { nombre: 'Lucía Basilio', email: 'lucia@test.com', telefono: '7571000013', colonia: 'El Peligro', verificado: false, avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150' },
      { nombre: 'Adolfo Ramírez', email: 'adolfo@test.com', telefono: '7571000014', colonia: '5 de Mayo', verificado: true, avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150' },
      { nombre: 'Marisol Navarro', email: 'marisol@test.com', telefono: '7571000015', colonia: 'Constitución', verificado: false, avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150' },
      { nombre: 'Héctor Salgado', email: 'hector.s@test.com', telefono: '7571000016', colonia: 'Benito Juárez', verificado: true, avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150' },
      { nombre: 'Verónica Tapia', email: 'veronica@test.com', telefono: '7571000017', colonia: 'Mirasol', verificado: true, avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150' },
      { nombre: 'Óscar Nava', email: 'oscar@test.com', telefono: '7571000018', colonia: 'FOVISSSTE', verificado: true, avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150' },
      { nombre: 'Rebeca Rendón', email: 'rebeca@test.com', telefono: '7571000019', colonia: 'Cuba', verificado: false, avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150' },
      { nombre: 'Erick Bautista', email: 'erick@test.com', telefono: '7571000020', colonia: 'Emiliano Zapata', verificado: true, avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150' },
      { nombre: 'Nadia Flores', email: 'nadia@test.com', telefono: '7571000021', colonia: 'La Angostura', verificado: true, avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150' },
      { nombre: 'Samuel Morales', email: 'samuel@test.com', telefono: '7571000022', colonia: 'Vicente Guerrero', verificado: false, avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150' },
      { nombre: 'Yolanda Catalán', email: 'yolanda@test.com', telefono: '7571000023', colonia: 'Mirasol', verificado: true, avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150' },
      { nombre: 'Gustavo Pineda', email: 'gustavo@test.com', telefono: '7571000024', colonia: 'San Diego', verificado: true, avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150' },
    ];

    const clientIds = {};
    for (const c of clientsData) {
      const res = await client.query(`
        INSERT INTO users (nombre, email, password_hash, rol, telefono, avatar_url, verificado)
        VALUES ($1, $2, $3, 'cliente', $4, $5, $6)
        RETURNING id
      `, [c.nombre, c.email, hash, c.telefono, c.avatar, c.verificado]);
      const cid = res.rows[0].id;
      clientIds[c.email] = cid;

      await client.query(`
        INSERT INTO client_profiles (user_id, colonia, trabajos_publicados, tasa_finalizacion, trabajadores_contratados, calificacion_promedio, total_resenas)
        VALUES ($1, $2, 0, 100, 0, 0, 0)
      `, [cid, c.colonia]);
    }

    console.log('🌱 Creando 55 trabajadores de práctica (incluyendo cuenta real iPhone 16 Pro Max)...');
    const workersData = [
      // Cuenta principal para iPhone 16 Pro Max
      {
        nombre: 'Mateo Solano Morales',
        email: 'trabajador@mischambitas.mx',
        telefono: '7572202026',
        avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150',
        categoria: 'Electricidad',
        especialidades: ['Instalaciones Residenciales', 'Tableros y Pastillas', 'Acometidas CFE', 'Iluminación LED', 'Cortocircuitos'],
        descripcion: 'Maestro electricista certificado en Tlapa de Comonfort con 9 años de experiencia en casas y comercios del Centro y San Francisco. Diagnóstico honesto y trabajo garantizado.',
        colonia: 'San Francisco',
        precio_visita: 180,
        precio_hora: 240,
        anios: 9,
        verif: 'verificado',
        disp: true,
        completados: 28,
      },
      // ELECTRICIDAD (4 más = 5 total)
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
        anios: 8,
        verif: 'verificado',
        disp: true,
        completados: 22,
      },
      {
        nombre: 'Tomás Herrera',
        email: 'tomas@test.com',
        telefono: '7572000002',
        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
        categoria: 'Electricidad',
        especialidades: ['Aire Acondicionado', 'Instalación de Ventiladores', 'Acometidas CFE'],
        descripcion: 'Técnico electricista comercial y residencial en Tlapa. Garantía por escrito en instalaciones.',
        colonia: 'Loma Bonita',
        precio_visita: 200,
        precio_hora: 250,
        anios: 6,
        verif: 'en_proceso',
        disp: true,
        completados: 16,
      },
      {
        nombre: 'Sergio Díaz',
        email: 'sergio@test.com',
        telefono: '7572000003',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        categoria: 'Electricidad',
        especialidades: ['Iluminación LED', 'Porteros Eléctricos', 'Mantenimiento Preventivo'],
        descripcion: 'Soluciones eléctricas modernas para negocios y hogares en San Antonio y Centro.',
        colonia: 'San Antonio',
        precio_visita: 130,
        precio_hora: 180,
        anios: 5,
        verif: 'verificado',
        disp: true,
        completados: 14,
      },
      {
        nombre: 'Rubén Galeana',
        email: 'ruben.g@test.com',
        telefono: '7572000025',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        categoria: 'Electricidad',
        especialidades: ['Tierras Físicas', 'Plantas de Emergencia', 'Cableado Comercial'],
        descripcion: 'Electricista industrial y residencial en Mirasol y alrededores.',
        colonia: 'Mirasol',
        precio_visita: 190,
        precio_hora: 260,
        anios: 10,
        verif: 'pendiente',
        disp: false,
        completados: 9,
      },

      // PLOMERÍA (5)
      {
        nombre: 'Pedro Gómez',
        email: 'pedro@test.com',
        telefono: '7572000004',
        avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
        categoria: 'Plomería',
        especialidades: ['Destape de Drenaje', 'Fugas de Agua', 'Instalación de Tinacos', 'Bombas de Agua'],
        descripcion: 'Servicio profesional de fontanería y plomería en general. Atención rápida para fugas urgentes y tinacos.',
        colonia: 'San Francisco',
        precio_visita: 180,
        precio_hora: 220,
        anios: 12,
        verif: 'verificado',
        disp: true,
        completados: 34,
      },
      {
        nombre: 'Raúl Medina',
        email: 'raul@test.com',
        telefono: '7572000005',
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
        categoria: 'Plomería',
        especialidades: ['Boilers de Gas y Solares', 'Instalación de Sanitarios', 'Grifería'],
        descripcion: 'Especialista en calentadores solares y boilers de paso. Reparaciones limpias con refacciones originales.',
        colonia: 'Aviación',
        precio_visita: 160,
        precio_hora: 200,
        anios: 10,
        verif: 'verificado',
        disp: true,
        completados: 27,
      },
      {
        nombre: 'Ignacio Santos',
        email: 'ignacio@test.com',
        telefono: '7572000006',
        avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
        categoria: 'Plomería',
        especialidades: ['Tubería de Cobre y CPVC', 'Filtraciones', 'Lavado de Cisternas'],
        descripcion: 'Plomero confiable y puntual. Localización de fugas ocultas sin romper de más.',
        colonia: 'El Alto',
        precio_visita: 150,
        precio_hora: 190,
        anios: 7,
        verif: 'verificado',
        disp: true,
        completados: 19,
      },
      {
        nombre: 'Armando Mendoza',
        email: 'armando@test.com',
        telefono: '7572000026',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
        categoria: 'Plomería',
        especialidades: ['Bombas Sumergibles', 'Flotadores Eléctricos', 'Redes Hidráulicas'],
        descripcion: 'Instalación hidráulica completa en casas nuevas y reparación de bombas presurizadoras.',
        colonia: 'Caltitlán',
        precio_visita: 170,
        precio_hora: 210,
        anios: 9,
        verif: 'verificado',
        disp: true,
        completados: 21,
      },
      {
        nombre: 'Fidel Morales',
        email: 'fidel@test.com',
        telefono: '7572000027',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
        categoria: 'Plomería',
        especialidades: ['Termofusión Tuboplus', 'Drenajes Residenciales', 'WC y Lavabos'],
        descripcion: 'Servicio de plomería económica en colonias FOVISSSTE, Constitución y 5 de Mayo.',
        colonia: 'FOVISSSTE',
        precio_visita: 140,
        precio_hora: 180,
        anios: 5,
        verif: 'en_proceso',
        disp: true,
        completados: 11,
      },

      // PINTURA (5)
      {
        nombre: 'María Rodríguez',
        email: 'maria@test.com',
        telefono: '7572000007',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
        categoria: 'Pintura',
        especialidades: ['Pintura Vinílica', 'Texturizado', 'Barniz en Madera', 'Resanado de Muros'],
        descripcion: 'Pintura profesional para interiores y exteriores. Acabados finos y protección de muebles al trabajar.',
        colonia: 'El Alto',
        precio_visita: 120,
        precio_hora: 160,
        anios: 6,
        verif: 'verificado',
        disp: true,
        completados: 20,
      },
      {
        nombre: 'Javier Morales',
        email: 'javier@test.com',
        telefono: '7572000008',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        categoria: 'Pintura',
        especialidades: ['Pintura Epóxica', 'Rótulos Comerciales', 'Efectos Decorativos'],
        descripcion: 'Aplicación de pintura vinílica, esmalte y epóxica para locales comerciales en el Centro.',
        colonia: 'Centro',
        precio_visita: 130,
        precio_hora: 180,
        anios: 9,
        verif: 'verificado',
        disp: true,
        completados: 24,
      },
      {
        nombre: 'Diana Benítez',
        email: 'diana@test.com',
        telefono: '7572000009',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        categoria: 'Pintura',
        especialidades: ['Pintado de Herrería', 'Fachadas de Altura', 'Sellador Antihumedad'],
        descripcion: 'Servicio detallado de pintura residencial con limpieza total al terminar.',
        colonia: 'San Francisco',
        precio_visita: 120,
        precio_hora: 160,
        anios: 4,
        verif: 'verificado',
        disp: true,
        completados: 15,
      },
      {
        nombre: 'Efrén Salgado',
        email: 'efren@test.com',
        telefono: '7572000028',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        categoria: 'Pintura',
        especialidades: ['Pasta Texturizada', 'Chukum y Estuco', 'Fachadas'],
        descripcion: 'Acabados decorativos en pasta y pintura exterior de alta durabilidad.',
        colonia: 'Benito Juárez',
        precio_visita: 140,
        precio_hora: 175,
        anios: 8,
        verif: 'pendiente',
        disp: true,
        completados: 12,
      },
      {
        nombre: 'Leticia Ortega',
        email: 'leticia@test.com',
        telefono: '7572000029',
        avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
        categoria: 'Pintura',
        especialidades: ['Recámaras Infantiles', 'Muros de Acento', 'Barniz Marino'],
        descripcion: 'Pintura interior detallada para hogares en San Diego y 5 de Mayo.',
        colonia: 'San Diego',
        precio_visita: 120,
        precio_hora: 165,
        anios: 5,
        verif: 'verificado',
        disp: false,
        completados: 13,
      },

      // ALBAÑILERÍA (5)
      {
        nombre: 'José Hernández',
        email: 'jose@test.com',
        telefono: '7572000010',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        categoria: 'Albañilería',
        especialidades: ['Pegado de Block', 'Colado de Losas', 'Aplanados', 'Cimentación'],
        descripcion: 'Maestro de obra con cuadrilla completa para ampliaciones, bardas, losas y obra nueva en Tlapa.',
        colonia: 'Contadero',
        precio_visita: 200,
        precio_hora: 280,
        anios: 15,
        verif: 'verificado',
        disp: true,
        completados: 41,
      },
      {
        nombre: 'Martín Gómez',
        email: 'martin@test.com',
        telefono: '7572000011',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
        categoria: 'Albañilería',
        especialidades: ['Yeso y Acabados', 'Escaleras de Concreto', 'Repellados'],
        descripcion: 'Especialista en acabados finos, escaleras y remodelaciones de locales comerciales.',
        colonia: 'El Tepeyac',
        precio_visita: 180,
        precio_hora: 250,
        anios: 11,
        verif: 'verificado',
        disp: true,
        completados: 29,
      },
      {
        nombre: 'Pedro Cruz',
        email: 'pedro.cruz@test.com',
        telefono: '7572000012',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        categoria: 'Albañilería',
        especialidades: ['Demoliciones', 'Bardas y Fachadas', 'Nivelación de Pisos'],
        descripcion: 'Trabajo resistente por jornada o destajo. Presupuestos transparentes desde la visita.',
        colonia: 'Centro',
        precio_visita: 150,
        precio_hora: 220,
        anios: 8,
        verif: 'verificado',
        disp: true,
        completados: 23,
      },
      {
        nombre: 'Vicente Aguilar',
        email: 'vicente@test.com',
        telefono: '7572000030',
        avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
        categoria: 'Albañilería',
        especialidades: ['Cisternas de Concreto', 'Muros de Contención', 'Zapata Corrida'],
        descripcion: 'Construcción de cisternas, muros de contención y cimentaciones en zonas con pendiente.',
        colonia: 'La Angostura',
        precio_visita: 200,
        precio_hora: 270,
        anios: 14,
        verif: 'verificado',
        disp: true,
        completados: 31,
      },
      {
        nombre: 'Raúl Chávez',
        email: 'raul.c@test.com',
        telefono: '7572000031',
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
        categoria: 'Albañilería',
        especialidades: ['Firmes de Concreto', 'Registros Sanitarios', 'Banquetas'],
        descripcion: 'Albañil confiable para arreglos medianos y pequeños en colonias Cuba y Emiliano Zapata.',
        colonia: 'Cuba',
        precio_visita: 150,
        precio_hora: 200,
        anios: 7,
        verif: 'pendiente',
        disp: true,
        completados: 10,
      },

      // CARPINTERÍA (4)
      {
        nombre: 'Ana Martínez',
        email: 'ana@test.com',
        telefono: '7572000013',
        avatar: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=150',
        categoria: 'Carpintería',
        especialidades: ['Muebles de Cocina', 'Puertas de Madera', 'Restauración', 'Muebles de Melamina'],
        descripcion: 'Carpintera y ebanista profesional. Diseños a la medida en pino, parota y melamina.',
        colonia: 'Loma Bonita',
        precio_visita: 180,
        precio_hora: 250,
        anios: 10,
        verif: 'verificado',
        disp: true,
        completados: 26,
      },
      {
        nombre: 'Ricardo Ortega',
        email: 'ricardo@test.com',
        telefono: '7572000014',
        avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
        categoria: 'Carpintería',
        especialidades: ['Clósets a la Medida', 'Repisas y Libreros', 'Lijado y Barnizado'],
        descripcion: 'Fabricación de clósets empotrados y cocinas integrales en Tlapa.',
        colonia: 'El Tepeyac',
        precio_visita: 170,
        precio_hora: 240,
        anios: 8,
        verif: 'verificado',
        disp: true,
        completados: 19,
      },
      {
        nombre: 'Manuel Vargas',
        email: 'manuel@test.com',
        telefono: '7572000015',
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
        categoria: 'Carpintería',
        especialidades: ['Estructuras de Madera', 'Pérgolas', 'Reparación de Puertas'],
        descripcion: 'Carpintería tradicional, pérgolas y ajuste de puertas que rozan por humedad.',
        colonia: 'Aviación',
        precio_visita: 150,
        precio_hora: 220,
        anios: 13,
        verif: 'verificado',
        disp: true,
        completados: 25,
      },
      {
        nombre: 'Saúl Pineda',
        email: 'saul@test.com',
        telefono: '7572000032',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        categoria: 'Carpintería',
        especialidades: ['Mostradores Comerciales', 'Vitrinas', 'Muebles de Baño'],
        descripcion: 'Muebles funcionales para comercios y oficinas en el Centro y San Francisco.',
        colonia: 'Constitución',
        precio_visita: 160,
        precio_hora: 210,
        anios: 6,
        verif: 'en_proceso',
        disp: true,
        completados: 11,
      },

      // LOSETA (4)
      {
        nombre: 'Luis Torres',
        email: 'luis@test.com',
        telefono: '7572000016',
        avatar: 'https://images.unsplash.com/photo-1499996860823-5214fcc65f8f?w=150',
        categoria: 'Loseta',
        especialidades: ['Piso Porcelanato', 'Azulejo para Baño', 'Piedra Decorativa', 'Zoclo'],
        descripcion: 'Instalación de pisos cerámicos y porcelanatos con niveladores y cortes limpios.',
        colonia: 'San Antonio',
        precio_visita: 150,
        precio_hora: 200,
        anios: 7,
        verif: 'verificado',
        disp: true,
        completados: 22,
      },
      {
        nombre: 'Héctor Romero',
        email: 'hector@test.com',
        telefono: '7572000017',
        avatar: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=150',
        categoria: 'Loseta',
        especialidades: ['Mosaico Veneciano', 'Loseta en Cocinas', 'Piso Rectificado'],
        descripcion: 'Colocación precisa de azulejo en baños, cocinas y escaleras.',
        colonia: 'Chapa',
        precio_visita: 170,
        precio_hora: 220,
        anios: 11,
        verif: 'verificado',
        disp: true,
        completados: 28,
      },
      {
        nombre: 'Mateo Aguilar',
        email: 'mateo@test.com',
        telefono: '7572000018',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
        categoria: 'Loseta',
        especialidades: ['Cantera', 'Fachaleta de Piedra', 'Reparación de Losetas'],
        descripcion: 'Recubrimientos en muros de piedra natural, fachaletas y reposición de piezas rotas.',
        colonia: 'Contadero',
        precio_visita: 160,
        precio_hora: 210,
        anios: 9,
        verif: 'verificado',
        disp: true,
        completados: 18,
      },
      {
        nombre: 'Noé Bautista',
        email: 'noe@test.com',
        telefono: '7572000033',
        avatar: 'https://images.unsplash.com/photo-1488161628813-04466f872be2?w=150',
        categoria: 'Loseta',
        especialidades: ['Piso Antiderrapante', 'Patios y Cocheras', 'Emboquillado'],
        descripcion: 'Colocación de piso cerámico desde $140/m² mano de obra en Vicente Guerrero y Mirasol.',
        colonia: 'Vicente Guerrero',
        precio_visita: 140,
        precio_hora: 190,
        anios: 6,
        verif: 'pendiente',
        disp: false,
        completados: 9,
      },

      // HERRERÍA (4)
      {
        nombre: 'Miguel Flores',
        email: 'miguel@test.com',
        telefono: '7572000019',
        avatar: 'https://images.unsplash.com/photo-1488161628813-04466f872be2?w=150',
        categoria: 'Herrería',
        especialidades: ['Puertas Automáticas', 'Protectores de Ventanas', 'Estructuras Metálicas', 'Pasamanos'],
        descripcion: 'Taller de herrería y soldadura en Tlapa. Portones modernos, barandales y techados.',
        colonia: 'Chapa',
        precio_visita: 150,
        precio_hora: 220,
        anios: 9,
        verif: 'verificado',
        disp: true,
        completados: 27,
      },
      {
        nombre: 'Esteban Solano',
        email: 'esteban@test.com',
        telefono: '7572000020',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        categoria: 'Herrería',
        especialidades: ['Mallas y Cercados', 'Techos de Lámina', 'Soldadura a Domicilio'],
        descripcion: 'Soldador móvil para reparación rápida de bisagras, portones caídos y techumbres.',
        colonia: 'El Alto',
        precio_visita: 130,
        precio_hora: 200,
        anios: 6,
        verif: 'verificado',
        disp: true,
        completados: 18,
      },
      {
        nombre: 'Carlos Ortiz',
        email: 'carlos.ortiz@test.com',
        telefono: '7572000021',
        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
        categoria: 'Herrería',
        especialidades: ['Portones Corredizos', 'Muebles de Fierro y Madera', 'Corte de Metal'],
        descripcion: 'Herrería residencial y comercial en Centro y San Diego.',
        colonia: 'Centro',
        precio_visita: 160,
        precio_hora: 230,
        anios: 10,
        verif: 'verificado',
        disp: true,
        completados: 24,
      },
      {
        nombre: 'Gildardo Tapia',
        email: 'gildardo@test.com',
        telefono: '7572000034',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        categoria: 'Herrería',
        especialidades: ['Cortinas Metálicas', 'Mantenimiento de Motores', 'Rejas'],
        descripcion: 'Fabricación e instalación de cortinas metálicas enrollables para locales.',
        colonia: '5 de Mayo',
        precio_visita: 180,
        precio_hora: 240,
        anios: 11,
        verif: 'verificado',
        disp: true,
        completados: 20,
      },

      // IMPERMEABILIZACIÓN (4)
      {
        nombre: 'Sofía Castro',
        email: 'sofia@test.com',
        telefono: '7572000022',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
        categoria: 'Impermeabilización',
        especialidades: ['Manto Preformado', 'Acrílico Fibratado', 'Tratamiento de Grietas', 'Poliuretano'],
        descripcion: 'Erradicación definitiva de goteras y filtraciones en losas antes de la temporada de lluvias.',
        colonia: 'Caltitlán',
        precio_visita: 120,
        precio_hora: 180,
        anios: 5,
        verif: 'verificado',
        disp: true,
        completados: 19,
      },
      {
        nombre: 'Antonio Vega',
        email: 'antonio@test.com',
        telefono: '7572000023',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
        categoria: 'Impermeabilización',
        especialidades: ['Impermeabilizante Cementoso', 'Paredes con Salitre', 'Sellado de Pretiles'],
        descripcion: 'Tratamiento contra humedad y salitre en muros y azoteas.',
        colonia: 'Loma Bonita',
        precio_visita: 130,
        precio_hora: 190,
        anios: 8,
        verif: 'verificado',
        disp: true,
        completados: 22,
      },
      {
        nombre: 'Andrés Delgado',
        email: 'andres@test.com',
        telefono: '7572000024',
        avatar: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=150',
        categoria: 'Impermeabilización',
        especialidades: ['Impermeabilización de Lámina', 'Sellado de Tornillería', 'Mantenimiento Anual'],
        descripcion: 'Garantía de 5 a 10 años según sistema impermeabilizante elegido.',
        colonia: 'Aviación',
        precio_visita: 120,
        precio_hora: 170,
        anios: 7,
        verif: 'verificado',
        disp: true,
        completados: 17,
      },
      {
        nombre: 'Marcos Nava',
        email: 'marcos@test.com',
        telefono: '7572000035',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
        categoria: 'Impermeabilización',
        especialidades: ['Sellado de Cisternas', 'Membrana de Refuerzo', 'Domos y Tragaluces'],
        descripcion: 'Atención en El Peligro, Emiliano Zapata y San Francisco.',
        colonia: 'El Peligro',
        precio_visita: 130,
        precio_hora: 185,
        anios: 6,
        verif: 'en_proceso',
        disp: true,
        completados: 11,
      },

      // AIRE ACONDICIONADO Y REFRIGERACIÓN (5 — alta demanda por clima cálido de Tlapa)
      {
        nombre: 'Daniel Villalobos',
        email: 'daniel.ac@test.com',
        telefono: '7572000036',
        avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150',
        categoria: 'Aire Acondicionado y Refrigeración',
        especialidades: ['Instalación de Minisplit', 'Lavado con Hidrolavadora', 'Carga de Gas R410A/R32', 'Refrigeradores'],
        descripcion: 'Técnico especializado en climas inverter y convencionales para el calor de Tlapa. Servicio limpio con bomba de vacío.',
        colonia: 'Centro',
        precio_visita: 200,
        precio_hora: 280,
        anios: 8,
        verif: 'verificado',
        disp: true,
        completados: 32,
      },
      {
        nombre: 'Emanuel Juárez',
        email: 'emanuel@test.com',
        telefono: '7572000037',
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
        categoria: 'Aire Acondicionado y Refrigeración',
        especialidades: ['Vitrinas Comerciales', 'Cuartos Fríos', 'Mantenimiento Minisplit'],
        descripcion: 'Soporte para tiendas de abarrotes, carnicerías y casas en San Francisco y Mirasol.',
        colonia: 'Mirasol',
        precio_visita: 220,
        precio_hora: 300,
        anios: 10,
        verif: 'verificado',
        disp: true,
        completados: 27,
      },
      {
        nombre: 'Kevin Catalán',
        email: 'kevin@test.com',
        telefono: '7572000038',
        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
        categoria: 'Aire Acondicionado y Refrigeración',
        especialidades: ['Desinstalación y Reubicación', 'Tarjetas Inverter', 'Fugas de Refrigerante'],
        descripcion: 'Atención rápida el mismo día en Tlapa Centro, FOVISSSTE y El Tepeyac.',
        colonia: 'FOVISSSTE',
        precio_visita: 180,
        precio_hora: 250,
        anios: 5,
        verif: 'verificado',
        disp: true,
        completados: 15,
      },
      {
        nombre: 'Brayan Rendón',
        email: 'brayan@test.com',
        telefono: '7572000039',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        categoria: 'Aire Acondicionado y Refrigeración',
        especialidades: ['Lavadoras y Refrigeradores', 'Cambio de Compresores', 'Termostatos'],
        descripcion: 'Reparación de línea blanca y refrigeración doméstica a domicilio.',
        colonia: 'San Francisco',
        precio_visita: 160,
        precio_hora: 220,
        anios: 6,
        verif: 'pendiente',
        disp: true,
        completados: 12,
      },
      {
        nombre: 'Hugo Montalvo',
        email: 'hugo@test.com',
        telefono: '7572000040',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
        categoria: 'Aire Acondicionado y Refrigeración',
        especialidades: ['Climas 1 a 3 Toneladas', 'Ductos', 'Mantenimiento Escolar/Oficinas'],
        descripcion: 'Mantenimiento preventivo y correctivo para oficinas y escuelas.',
        colonia: 'Benito Juárez',
        precio_visita: 200,
        precio_hora: 280,
        anios: 9,
        verif: 'verificado',
        disp: false,
        completados: 19,
      },

      // CERRAJERÍA (5)
      {
        nombre: 'Jorge Luis Alarcón',
        email: 'jorge.cerrajero@test.com',
        telefono: '7572000041',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
        categoria: 'Cerrajería',
        especialidades: ['Apertura sin Daño', 'Cambio de Chapas', 'Chapas Inteligentes', 'Candados de Alta Seguridad'],
        descripcion: 'Cerrajería de emergencia a domicilio en todo Tlapa. Apertura limpia de puertas y cambio de combinaciones.',
        colonia: 'Centro',
        precio_visita: 200,
        precio_hora: 250,
        anios: 11,
        verif: 'verificado',
        disp: true,
        completados: 36,
      },
      {
        nombre: 'Alberto Basilio',
        email: 'alberto.c@test.com',
        telefono: '7572000042',
        avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
        categoria: 'Cerrajería',
        especialidades: ['Cerraduras Residenciales', 'Duplicado a Domicilio', 'Ajuste de Pasadores'],
        descripcion: 'Instalación de chapas Phillips, Yale y cerraduras electrónicas.',
        colonia: 'San Diego',
        precio_visita: 170,
        precio_hora: 220,
        anios: 7,
        verif: 'verificado',
        disp: true,
        completados: 21,
      },
      {
        nombre: 'Ernesto Leyva',
        email: 'ernesto@test.com',
        telefono: '7572000043',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        categoria: 'Cerrajería',
        especialidades: ['Cerrajería Automotriz Básica', 'Cortinas Comerciales', 'Cambio de Combinación'],
        descripcion: 'Atención rápida en San Antonio, Caltitlán y Aviación.',
        colonia: 'San Antonio',
        precio_visita: 180,
        precio_hora: 230,
        anios: 8,
        verif: 'verificado',
        disp: true,
        completados: 18,
      },
      {
        nombre: 'Ismael Romero',
        email: 'ismael@test.com',
        telefono: '7572000044',
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
        categoria: 'Cerrajería',
        especialidades: ['Puertas Trabadas', 'Extracción de Llave Rota', 'Cerraduras de Vidrio'],
        descripcion: 'Rescate de llaves partidas y reparación de cerraduras para locales comerciales.',
        colonia: 'Caltitlán',
        precio_visita: 160,
        precio_hora: 200,
        anios: 5,
        verif: 'en_proceso',
        disp: true,
        completados: 13,
      },
      {
        nombre: 'Adrián Bello',
        email: 'adrian.b@test.com',
        telefono: '7572000045',
        avatar: 'https://images.unsplash.com/photo-1488161628813-04466f872be2?w=150',
        categoria: 'Cerrajería',
        especialidades: ['Chapas de Portón', 'Cilindros de Seguridad', 'Mantenimiento'],
        descripcion: 'Servicio económico y honesto en El Tepeyac y 5 de Mayo.',
        colonia: '5 de Mayo',
        precio_visita: 150,
        precio_hora: 200,
        anios: 4,
        verif: 'pendiente',
        disp: false,
        completados: 7,
      },

      // TABLAROCA Y YESO (5)
      {
        nombre: 'Rodrigo Castellanos',
        email: 'rodrigo.t@test.com',
        telefono: '7572000046',
        avatar: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=150',
        categoria: 'Tablaroca y Yeso',
        especialidades: ['Muros Divisorios', 'Plafones con Luz Indirecta', 'Durock Exterior', 'Pasta Lisa'],
        descripcion: 'Divisiones rápidas para oficinas, consultorios y cuartos sin obra pesada en Tlapa.',
        colonia: 'Centro',
        precio_visita: 160,
        precio_hora: 230,
        anios: 8,
        verif: 'verificado',
        disp: true,
        completados: 23,
      },
      {
        nombre: 'César Navarrete',
        email: 'cesar@test.com',
        telefono: '7572000047',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
        categoria: 'Tablaroca y Yeso',
        especialidades: ['Cielo Falso Registrable', 'Nichos para TV', 'Reparación de Huecos'],
        descripcion: 'Diseños modernos en tablaroca con luz LED integrada y acabado listo para pintar.',
        colonia: 'San Francisco',
        precio_visita: 150,
        precio_hora: 220,
        anios: 7,
        verif: 'verificado',
        disp: true,
        completados: 19,
      },
      {
        nombre: 'Ángel Neri',
        email: 'angel@test.com',
        telefono: '7572000048',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        categoria: 'Tablaroca y Yeso',
        especialidades: ['Yeso Pulido en Techos', 'Molduras', 'Tablaroca Antihumedad'],
        descripcion: 'Acabados finos de yeso en techos y muros interiores.',
        colonia: 'Mirasol',
        precio_visita: 150,
        precio_hora: 210,
        anios: 9,
        verif: 'verificado',
        disp: true,
        completados: 21,
      },
      {
        nombre: 'Diego Solís',
        email: 'diego.s@test.com',
        telefono: '7572000049',
        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
        categoria: 'Tablaroca y Yeso',
        especialidades: ['Muros Acústicos', 'Ampliación de Locales', 'Basecoat'],
        descripcion: 'Instalación de Durock para fachadas y muros húmedos.',
        colonia: 'Constitución',
        precio_visita: 160,
        precio_hora: 220,
        anios: 6,
        verif: 'en_proceso',
        disp: true,
        completados: 11,
      },
      {
        nombre: 'Pablo Figueroa',
        email: 'pablo.f@test.com',
        telefono: '7572000050',
        avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
        categoria: 'Tablaroca y Yeso',
        especialidades: ['Cajillos', 'Reparaciones Menores', 'Sellado de Juntas'],
        descripcion: 'Reparaciones rápidas en yeso y tablaroca en Emiliano Zapata y La Angostura.',
        colonia: 'Emiliano Zapata',
        precio_visita: 140,
        precio_hora: 190,
        anios: 5,
        verif: 'pendiente',
        disp: false,
        completados: 8,
      },

      // JARDINERÍA Y LIMPIEZA (4)
      {
        nombre: 'Rosaura García',
        email: 'rosaura@test.com',
        telefono: '7572000051',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
        categoria: 'Jardinería y Limpieza',
        especialidades: ['Limpieza Profunda Post-Obra', 'Lavado de Cisternas', 'Desinfección de Tinacos'],
        descripcion: 'Equipo de limpieza profunda para casas recién construidas, oficinas, cisternas y tinacos en Tlapa.',
        colonia: 'Loma Bonita',
        precio_visita: 130,
        precio_hora: 170,
        anios: 6,
        verif: 'verificado',
        disp: true,
        completados: 26,
      },
      {
        nombre: 'Félix Morales',
        email: 'felix@test.com',
        telefono: '7572000052',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        categoria: 'Jardinería y Limpieza',
        especialidades: ['Poda de Árboles', 'Deshierbe de Terrenos', 'Diseño de Jardines'],
        descripcion: 'Limpieza de lotes baldíos, poda segura de árboles cercanos a cables y mantenimiento de pasto.',
        colonia: 'Aviación',
        precio_visita: 140,
        precio_hora: 180,
        anios: 8,
        verif: 'verificado',
        disp: true,
        completados: 23,
      },
      {
        nombre: 'Maribel Santos',
        email: 'maribel@test.com',
        telefono: '7572000053',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        categoria: 'Jardinería y Limpieza',
        especialidades: ['Limpieza de Locales', 'Vidrios y Fachadas', 'Organización de Bodegas'],
        descripcion: 'Limpieza residencial y comercial por jornada en Centro y San Francisco.',
        colonia: 'Centro',
        precio_visita: 120,
        precio_hora: 160,
        anios: 5,
        verif: 'verificado',
        disp: true,
        completados: 18,
      },
      {
        nombre: 'Lorenzo Cruz',
        email: 'lorenzo@test.com',
        telefono: '7572000054',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
        categoria: 'Jardinería y Limpieza',
        especialidades: ['Fumigación Orgánica', 'Riego', 'Retiro de Maleza'],
        descripcion: 'Mantenimiento de huertos familiares, patios y jardines en Tepeyac y Chapa.',
        colonia: 'El Tepeyac',
        precio_visita: 130,
        precio_hora: 170,
        anios: 7,
        verif: 'pendiente',
        disp: true,
        completados: 12,
      },
    ];

    const workerIds = {};
    const workerProfileIds = {};
    for (const w of workersData) {
      const res = await client.query(`
        INSERT INTO users (nombre, email, password_hash, rol, telefono, avatar_url, verificado)
        VALUES ($1, $2, $3, 'trabajador', $4, $5, $6)
        RETURNING id
      `, [w.nombre, w.email, hash, w.telefono, w.avatar, w.verif === 'verificado']);
      const wid = res.rows[0].id;
      workerIds[w.email] = wid;

      const wpRes = await client.query(`
        INSERT INTO worker_profiles (
          user_id, categoria, especialidades, descripcion,
          municipio, colonia, radio_km, disponible,
          precio_visita, precio_hora, nivel_verificacion,
          anios_experiencia, trabajos_completados, calificacion_promedio, total_resenas
        ) VALUES ($1, $2, $3, $4, 'Tlapa de Comonfort', $5, 30, $6, $7, $8, $9, $10, $11, 0, 0)
        RETURNING id
      `, [
        wid,
        w.categoria,
        w.especialidades,
        w.descripcion,
        w.colonia,
        w.disp,
        w.precio_visita,
        w.precio_hora,
        w.verif,
        w.anios,
        w.completados,
      ]);
      workerProfileIds[w.email] = wpRes.rows[0].id;
    }

    console.log('🌱 Insertando evidencias de portafolio...');
    const evidenceImages = {
      'Electricidad': 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=500',
      'Plomería': 'https://images.unsplash.com/photo-1581244277943-fe4a9c777189?w=500',
      'Pintura': 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=500',
      'Albañilería': 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?w=500',
      'Carpintería': 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?w=500',
      'Loseta': 'https://images.unsplash.com/photo-1502005229762-fc1b2381f083?w=500',
      'Herrería': 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=500',
      'Impermeabilización': 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=500',
      'Aire Acondicionado y Refrigeración': 'https://images.unsplash.com/photo-1631545806609-6463b4b5f9c1?w=500',
      'Cerrajería': 'https://images.unsplash.com/photo-1558002038-1055907df827?w=500',
      'Tablaroca y Yeso': 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=500',
      'Jardinería y Limpieza': 'https://images.unsplash.com/photo-1558904541-efa843a96f01?w=500',
    };

    for (const w of workersData) {
      const wpId = workerProfileIds[w.email];
      await client.query(`
        INSERT INTO evidences (worker_id, titulo, descripcion, imagen_url, categoria)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        wpId,
        `Proyecto terminado de ${w.categoria}`,
        `Trabajo ejecutado en la colonia ${w.colonia}, Tlapa de Comonfort. Acabados revisados con el cliente.`,
        evidenceImages[w.categoria] || 'https://images.unsplash.com/photo-1581094288338-2314dddb7ecc?w=500',
        w.categoria,
      ]);
    }

    // Evidencias extra para la cuenta principal del trabajador (iPhone 16 Pro Max)
    await client.query(`
      INSERT INTO evidences (worker_id, titulo, descripcion, imagen_url, categoria) VALUES
        ($1, 'Centro de carga de 12 circuitos', 'Renovación completa con pastillas independientes en Col. Centro.', 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=500', 'Electricidad'),
        ($1, 'Iluminación LED comercial', 'Instalación de rieles y lámparas en local de San Francisco.', 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500', 'Electricidad')
    `, [workerProfileIds['trabajador@mischambitas.mx']]);

    console.log('🌱 Insertando chambas (jobs) en todas las categorías y estados...');
    const jobsData = [
      // Chambas de José Luis Casarez (cliente@mischambitas.mx - iPhone 17 Pro Max)
      { key: 'j_casarez_activa_1', email: 'cliente@mischambitas.mx', titulo: 'Cambio de centro de carga y tierra física', desc: 'La pastilla principal se bota al encender la bomba y el microondas. Requiero revisión de tablero de 8 pastillas y conexión a tierra.', cat: 'Electricidad', col: 'Centro', min: 1000, max: 1800, np: 'moderado', urg: 'urgente', est: 'activa' },
      { key: 'j_casarez_activa_2', email: 'cliente@mischambitas.mx', titulo: 'Mantenimiento preventivo de 2 minisplits', desc: 'Limpieza profunda con hidrolavadora y revisión de gas en 2 equipos de 1 tonelada antes de la temporada de calor.', cat: 'Aire Acondicionado y Refrigeración', col: 'Centro', min: 900, max: 1500, np: 'moderado', urg: 'esta_semana', est: 'activa' },
      { key: 'j_casarez_proc', email: 'cliente@mischambitas.mx', titulo: 'Instalación de iluminación LED en patio', desc: 'Colocar 4 arbotantes exteriores con fotocelda y cableado oculto en poliducto.', cat: 'Electricidad', col: 'San Francisco', min: 800, max: 1300, np: 'moderado', urg: 'esta_semana', est: 'en_proceso' },
      { key: 'j_casarez_fin_pend', email: 'cliente@mischambitas.mx', titulo: 'Instalación de 3 ventiladores de techo', desc: 'Armado y balanceo de 3 ventiladores con luz en recámaras.', cat: 'Electricidad', col: 'Centro', min: 900, max: 1400, np: 'moderado', urg: 'programada', est: 'finalizada' },

      // Chambas base ERS + amplificación Tlapa
      { key: 'j_carlos_1', email: 'carlos@test.com', titulo: 'Instalación de centro de carga eléctrico', desc: 'Necesito instalar un centro de carga y acometida eléctrica para 8 pastillas termomagnéticas. Ya compré el material.', cat: 'Electricidad', col: 'Centro', min: 1200, max: 2500, np: 'moderado', urg: 'urgente', est: 'activa' },
      { key: 'j_carlos_2', email: 'carlos@test.com', titulo: 'Reparar fuga en lavabo de baño', desc: 'El lavabo del baño principal gotea por la parte inferior, requiere cambio de empaques o llave mezcladora.', cat: 'Plomería', col: 'San Francisco', min: 300, max: 600, np: 'economico', urg: 'esta_semana', est: 'activa' },
      { email: 'laura@test.com', titulo: 'Pintura exterior fachada de 2 niveles', desc: 'Pintar fachada completa de casa de dos pisos. Yo pongo la pintura, requiero andamios y mano de obra.', cat: 'Pintura', col: 'Centro', min: 3000, max: 6000, np: 'abierto', urg: 'programada', est: 'activa' },
      { key: 'j_laura_loseta', email: 'laura@test.com', titulo: 'Colocar piso cerámico en sala comedor', desc: 'Aprox 35 metros cuadrados de loseta cerámica 60x60 en planta baja. Ya tengo el adhesivo y la loseta.', cat: 'Loseta', col: 'San Francisco', min: 2500, max: 5000, np: 'abierto', urg: 'esta_semana', est: 'activa' },
      { email: 'roberto@test.com', titulo: 'Librero empotrado en madera de pino', desc: 'Librero a la pared con 5 repisas reforzadas, medidas 2m x 1.5m con acabado barniz brillante.', cat: 'Carpintería', col: 'El Alto', min: 4000, max: 7500, np: 'abierto', urg: 'programada', est: 'activa' },
      { email: 'elena@test.com', titulo: 'Construcción de barda perimetral', desc: 'Barda de tabique rojo de 12 metros de largo por 2 metros de alto con zapata corrida.', cat: 'Albañilería', col: 'Aviación', min: 9000, max: 16000, np: 'abierto', urg: 'esta_semana', est: 'activa' },
      { key: 'j_elena_proc', email: 'elena@test.com', titulo: 'Protecciones de acero para ventanas', desc: 'Fabricación e instalación de rejas de fierro cuadrado de 1/2 pulgada para tres ventanas.', cat: 'Herrería', col: 'Aviación', min: 2000, max: 4000, np: 'abierto', urg: 'esta_semana', est: 'en_proceso' },
      { email: 'patricia@test.com', titulo: 'Impermeabilización de techo plano 80 m2', desc: 'Retirar impermeabilizante viejo y colocar acrílico fibratado de 5 años.', cat: 'Impermeabilización', col: 'Loma Bonita', min: 3500, max: 6500, np: 'abierto', urg: 'urgente', est: 'activa' },
      { email: 'fernando@test.com', titulo: 'Instalación de ventiladores de techo', desc: '3 ventiladores nuevos en recámaras, requiere cablear tramo corto en losa.', cat: 'Electricidad', col: 'El Tepeyac', min: 800, max: 1500, np: 'moderado', urg: 'esta_semana', est: 'activa' },
      { email: 'gabriela@test.com', titulo: 'Instalación de calentador solar 12 tubos', desc: 'Subir calentador solar a azotea, armarlo y conectarlo al tinaco y red de agua caliente.', cat: 'Plomería', col: 'Contadero', min: 1200, max: 2000, np: 'moderado', urg: 'esta_semana', est: 'activa' },
      { email: 'alejandro@test.com', titulo: 'Remodelación de baño completo', desc: 'Quitar azulejo viejo, colocar loseta nueva en muros y piso, y cambiar taza y lavabo.', cat: 'Loseta', col: 'Centro', min: 7000, max: 13000, np: 'abierto', urg: 'programada', est: 'activa' },
      { email: 'monica@test.com', titulo: 'Fabricación de portón corredizo 3m', desc: 'Portón metálico moderno de 3m x 2.2m con puerta peatonal integrada en color chocolate.', cat: 'Herrería', col: 'San Antonio', min: 8500, max: 14000, np: 'abierto', urg: 'programada', est: 'activa' },
      { email: 'david@test.com', titulo: 'Construcción de asador exterior', desc: 'Construir asador con ladrillo refractario y barra pequeña en patio trasero.', cat: 'Albañilería', col: 'Chapa', min: 4500, max: 8500, np: 'abierto', urg: 'programada', est: 'activa' },
      { key: 'j_david_imp', email: 'david@test.com', titulo: 'Goteras severas en techo de lámina', desc: 'Techo de lámina en bodega pequeña gotea en uniones. Requiere sellado y tornillería.', cat: 'Impermeabilización', col: 'Chapa', min: 900, max: 2200, np: 'moderado', urg: 'urgente', est: 'activa' },
      { email: 'carmen@test.com', titulo: 'Apertura de chapa trabada y cambio de cilindro', desc: 'Se trabó la chapa principal de madera y prefiero cambiarla por una de mayor seguridad.', cat: 'Cerrajería', col: 'Caltitlán', min: 350, max: 700, np: 'economico', urg: 'urgente', est: 'activa' },
      { email: 'jorge.p@test.com', titulo: 'Muro divisorio de tablaroca en oficina', desc: 'Dividir un local comercial de 4m x 2.6m con puerta incluida, acabado listo para pintar.', cat: 'Tablaroca y Yeso', col: 'San Diego', min: 2800, max: 4500, np: 'abierto', urg: 'esta_semana', est: 'activa' },
      { email: 'adolfo@test.com', titulo: 'Lavado y desinfección de cisterna 5,000L', desc: 'Vaciar, tallar y desinfectar cisterna subterránea + limpieza de tinaco en azotea.', cat: 'Jardinería y Limpieza', col: '5 de Mayo', min: 450, max: 850, np: 'economico', urg: 'esta_semana', est: 'activa' },
      { email: 'veronica@test.com', titulo: 'Instalación de minisplit inverter 1.5 ton', desc: 'Equipo nuevo en recámara de planta alta, requiere perforación de muro y pastilla dedicada.', cat: 'Aire Acondicionado y Refrigeración', col: 'Mirasol', min: 1400, max: 2200, np: 'moderado', urg: 'urgente', est: 'activa' },
      { email: 'oscar@test.com', titulo: 'Plafón con luz indirecta en sala', desc: 'Cajillo perimetral de tablaroca de 16 metros lineales con tira LED.', cat: 'Tablaroca y Yeso', col: 'FOVISSSTE', min: 3200, max: 5200, np: 'abierto', urg: 'programada', est: 'activa' },
      { email: 'hector.s@test.com', titulo: 'Poda de dos árboles y deshierbe de patio', desc: 'Árboles de mango crecidos cerca del cableado de calle, más limpieza de patio.', cat: 'Jardinería y Limpieza', col: 'Benito Juárez', min: 600, max: 1100, np: 'moderado', urg: 'esta_semana', est: 'activa' },
      { email: 'nadia@test.com', titulo: 'Cambio de chapa inteligente en puerta principal', desc: 'Ya tengo la cerradura digital, necesito instalación limpia en puerta de madera.', cat: 'Cerrajería', col: 'La Angostura', min: 500, max: 900, np: 'moderado', urg: 'esta_semana', est: 'activa' },
      { email: 'erick@test.com', titulo: 'Refrigerador comercial no enfría abajo', desc: 'Vitrina enfriadora de tienda de abarrotes trabaja el motor pero no baja temperatura.', cat: 'Aire Acondicionado y Refrigeración', col: 'Emiliano Zapata', min: 600, max: 1400, np: 'moderado', urg: 'urgente', est: 'activa' },
      { email: 'yolanda@test.com', titulo: 'Reparación de cortocircuito en cocina', desc: 'Al conectar la licuadora saltan chispas en el contacto doble y huele a quemado.', cat: 'Electricidad', col: 'Mirasol', min: 350, max: 700, np: 'economico', urg: 'urgente', est: 'activa' },
      { email: 'gustavo@test.com', titulo: 'Conexión de bomba de agua automática', desc: 'Instalar bomba de 1/2 HP con electronivel entre cisterna y tinaco.', cat: 'Plomería', col: 'San Diego', min: 700, max: 1300, np: 'moderado', urg: 'esta_semana', est: 'activa' },
      { email: 'lucia@test.com', titulo: 'Cancelación de prueba: puerta de herrería', desc: 'Se pospuso la remodelación del zaguán por viaje familiar.', cat: 'Herrería', col: 'El Peligro', min: 2500, max: 4000, np: 'abierto', urg: 'programada', est: 'cancelada' },
      { email: 'marisol@test.com', titulo: 'Cancelación de prueba: pintura de local', desc: 'El propietario decidió pintar hasta el próximo mes.', cat: 'Pintura', col: 'Constitución', min: 1500, max: 2500, np: 'moderado', urg: 'programada', est: 'cancelada' },
    ];

    const jobByKey = {};
    const allJobIds = [];
    for (const j of jobsData) {
      const cid = clientIds[j.email];
      const res = await client.query(`
        INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, presupuesto_min, presupuesto_max, nivel_precio, urgencia, estado)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING id
      `, [cid, j.titulo, j.desc, j.cat, j.col, j.min, j.max, j.np, j.urg, j.est]);
      allJobIds.push(res.rows[0].id);
      if (j.key) jobByKey[j.key] = res.rows[0].id;
    }

    console.log('🌱 Creando postulaciones coherentes...');
    await client.query(`
      INSERT INTO applications (job_id, worker_id, precio, tiempo_est, mensaje, estado) VALUES
        -- Para chamba activa 1 de José Luis Casarez (con 2 postulaciones pendientes)
        ($1, $2, 1350, '1 día', 'Hola José Luis, tengo disponibilidad inmediata en el Centro para cambiar el centro de carga y colocar varilla Copperweld.', 'pendiente'),
        ($1, $3, 1500, '1 día', 'Buenas tardes, puedo revisar hoy el balanceo de cargas y dejar instaladas las pastillas.', 'pendiente'),
        -- Para chamba en proceso de José Luis Casarez (trabajador@mischambitas.mx aceptado)
        ($4, $5, 1100, '1 día', 'Listo para instalar los 4 arbotantes con fotocelda y poliducto galvanizado.', 'aceptada'),
        ($4, $2, 1250, '1 día', 'Cuento con herramienta y escalera para la instalación en patio.', 'rechazada'),
        -- Para chamba finalizada de José Luis Casarez (trabajador@mischambitas.mx aceptado, lista para calificar)
        ($6, $5, 1150, '5 horas', 'Instalación y balanceo completo de los 3 ventiladores con apagadores independientes.', 'aceptada'),
        -- Chambas ERS clásicas
        ($7, $2, 1900, '1 día', 'Hola Carlos, con gusto te ayudo con la instalación del centro de carga. Cuento con herramientas y equipo de seguridad.', 'pendiente'),
        ($7, $3, 2200, '2 días', 'Tengo disponibilidad esta semana para acometidas y centros de carga.', 'pendiente'),
        ($8, $9, 400, '3 horas', 'Puedo pasar hoy mismo a revisar la fuga y cambiar empaques.', 'pendiente'),
        ($8, $10, 500, '2 horas', 'Tengo refacciones y herramientas listas para cambiar la mezcladora.', 'pendiente'),
        ($11, $12, 3800, '3 días', 'Cobro por metro cuadrado con separadores autonivelantes.', 'pendiente'),
        ($11, $13, 4200, '2 días', 'Amplia experiencia en porcelanato y pisos rectificados.', 'pendiente'),
        ($14, $15, 3200, '4 días', 'Fabricamos con perfil reforzado y pintura anticorrosiva.', 'aceptada'),
        ($16, $17, 1800, '1 día', 'Sellador de poliuretano y cinta asfáltica en uniones.', 'pendiente')
    `, [
      jobByKey['j_casarez_activa_1'], workerIds['juan@test.com'], workerIds['sergio@test.com'],
      jobByKey['j_casarez_proc'], workerIds['trabajador@mischambitas.mx'],
      jobByKey['j_casarez_fin_pend'],
      jobByKey['j_carlos_1'],
      jobByKey['j_carlos_2'], workerIds['pedro@test.com'], workerIds['ignacio@test.com'],
      jobByKey['j_laura_loseta'], workerIds['luis@test.com'], workerIds['hector@test.com'],
      jobByKey['j_elena_proc'], workerIds['miguel@test.com'],
      jobByKey['j_david_imp'], workerIds['sofia@test.com'],
    ]);

    // Postulaciones extra distribuidas en las chambas activas para realismo
    const extraAppPairs = [
      { idx: 20, worker: 'daniel.ac@test.com', precio: 1800, tiempo: '4 horas', msg: 'Llevo bomba de vacío, manómetros y cableado de uso rudo.' },
      { idx: 20, worker: 'kevin@test.com', precio: 1700, tiempo: '1 día', msg: 'Instalación completa con garantía de 1 año en vacío y drenaje.' },
      { idx: 18, worker: 'jorge.cerrajero@test.com', precio: 550, tiempo: '45 min', msg: 'Llego en 20 minutos a Caltitlán sin dañar el marco.' },
      { idx: 19, worker: 'rodrigo.t@test.com', precio: 3600, tiempo: '2 días', msg: 'Incluye estructura metálica calibre 26, pasta y lijado fino.' },
      { idx: 22, worker: 'rosaura@test.com', precio: 650, tiempo: '4 horas', msg: 'Limpieza con desinfectante grado alimenticio para cisterna y tinaco.' },
      { idx: 25, worker: 'yolanda@test.com', precio: 550, tiempo: '2 horas', msg: '' },
    ].filter((x) => x.worker !== 'yolanda@test.com');

    for (const ap of extraAppPairs) {
      if (allJobIds[ap.idx] && workerIds[ap.worker]) {
        await client.query(`
          INSERT INTO applications (job_id, worker_id, precio, tiempo_est, mensaje, estado)
          VALUES ($1, $2, $3, $4, $5, 'pendiente')
          ON CONFLICT (job_id, worker_id) DO NOTHING
        `, [allJobIds[ap.idx], workerIds[ap.worker], ap.precio, ap.tiempo, ap.msg]);
      }
    }

    console.log('🌱 Creando historial de trabajos finalizados y reseñas reales...');
    const completedSpecs = [
      { c: 'carlos@test.com', w: 'juan@test.com', titulo: 'Instalación de reflectores LED exteriores', cat: 'Electricidad', col: 'Centro', cal: 5, com: 'Excelente trabajo de Juan. Muy ordenado y puntual.', resp: 'Muchas gracias Carlos, quedo a tus órdenes.', wCal: 5, wCom: 'Excelente cliente, todo muy claro.' },
      { c: 'laura@test.com', w: 'pedro@test.com', titulo: 'Instalación de tarja de cocina y mezcladora', cat: 'Plomería', col: 'San Francisco', cal: 5, com: 'Pedro fue muy profesional y limpio.', resp: 'Gracias Laura por la confianza.', wCal: 5, wCom: 'Muy buen trato y pago puntual.' },
      { c: 'roberto@test.com', w: 'maria@test.com', titulo: 'Pintado de sala comedor y pasillo', cat: 'Pintura', col: 'El Alto', cal: 4, com: 'Trabajo muy bonito, buen acabado.', resp: 'Gracias Roberto, saludos.', wCal: 5, wCom: 'Cliente amable y atento.' },
      { c: 'elena@test.com', w: 'ana@test.com', titulo: 'Ajuste de 5 puertas interiores de madera', cat: 'Carpintería', col: 'Aviación', cal: 5, com: 'Ana es muy hábil y detallista.', resp: 'Gracias Elena.', wCal: 5, wCom: 'Excelente comunicación.' },
      { c: 'patricia@test.com', w: 'miguel@test.com', titulo: 'Reparación de bisagras portón principal', cat: 'Herrería', col: 'Loma Bonita', cal: 5, com: 'Arregló el portón en menos de una hora.', resp: 'Un placer ayudarle Patricia.', wCal: 5, wCom: 'Muy recomendable como cliente.' },
      { c: 'fernando@test.com', w: 'sofia@test.com', titulo: 'Sellado de gotera en baño y tragaluz', cat: 'Impermeabilización', col: 'El Tepeyac', cal: 5, com: 'Llovió fuerte y no entró ni una gota.', resp: 'Gracias Fernando.', wCal: 5, wCom: 'Todo en orden desde el inicio.' },
      { c: 'gabriela@test.com', w: 'luis@test.com', titulo: 'Colocación azulejo cocina', cat: 'Loseta', col: 'Contadero', cal: 5, com: 'Juntas perfectas, súper profesional.', resp: 'Gracias Gabriela.', wCal: 4, wCom: 'Buena experiencia.' },
      { c: 'alejandro@test.com', w: 'jose@test.com', titulo: 'Nivelado y firme de concreto en cochera', cat: 'Albañilería', col: 'Centro', cal: 5, com: 'Firme muy resistente y bien nivelado.', resp: 'Saludos Alejandro.', wCal: 5, wCom: 'Excelente contratante.' },
      { c: 'carmen@test.com', w: 'trabajador@mischambitas.mx', titulo: 'Cambio de pastillas y cableado de sala', cat: 'Electricidad', col: 'Caltitlán', cal: 5, com: 'Mateo explicó todo muy bien y dejó limpio.', resp: 'Muchas gracias Carmen, a la orden.', wCal: 5, wCom: 'Cliente muy amable en Caltitlán.' },
      { c: 'jorge.p@test.com', w: 'trabajador@mischambitas.mx', titulo: 'Instalación de iluminación en local comercial', cat: 'Electricidad', col: 'San Diego', cal: 5, com: 'Muy puntual y precio justo.', resp: 'Un gusto apoyar tu negocio.', wCal: 5, wCom: 'Pago inmediato al terminar.' },
      { c: 'veronica@test.com', w: 'daniel.ac@test.com', titulo: 'Mantenimiento anual de 2 climas', cat: 'Aire Acondicionado y Refrigeración', col: 'Mirasol', cal: 5, com: 'Quedaron enfriando como nuevos.', resp: 'Gracias Verónica, nos vemos el próximo año.', wCal: 5, wCom: 'Excelente cliente.' },
      { c: 'oscar@test.com', w: 'jorge.cerrajero@test.com', titulo: 'Cambio de chapa residencial de seguridad', cat: 'Cerrajería', col: 'FOVISSSTE', cal: 5, com: 'Llegó rápido y no maltrató la puerta.', resp: 'Gracias Óscar.', wCal: 5, wCom: 'Todo claro y puntual.' },
      { c: 'nadia@test.com', w: 'rodrigo.t@test.com', titulo: 'Muro de tablaroca para estudio', cat: 'Tablaroca y Yeso', col: 'La Angostura', cal: 5, com: 'Súper rápido y sin polvo excesivo.', resp: 'A la orden Nadia.', wCal: 5, wCom: 'Muy atenta.' },
      { c: 'erick@test.com', w: 'rosaura@test.com', titulo: 'Limpieza profunda de tienda y bodega', cat: 'Jardinería y Limpieza', col: 'Emiliano Zapata', cal: 5, com: 'Dejaron impecable todo el local.', resp: 'Gracias Erick.', wCal: 5, wCom: 'Excelente trato.' },
      { c: 'monica@test.com', w: 'carlos.ortiz@test.com', titulo: 'Barandal de escalera en herrería', cat: 'Herrería', col: 'Centro', cal: 5, com: 'Diseño moderno y soldadura muy limpia.', resp: 'Gracias Mónica.', wCal: 5, wCom: 'Excelente cliente.' },
      { c: 'david@test.com', w: 'martin@test.com', titulo: 'Repellado de barda trasera', cat: 'Albañilería', col: 'Chapa', cal: 4, com: 'Muy buen acabado y resistencia.', resp: 'Gracias David.', wCal: 5, wCom: 'Todo bien.' },
      { c: 'carlos@test.com', w: 'trabajador@mischambitas.mx', titulo: 'Revisión de acometida bifásica', cat: 'Electricidad', col: 'Centro', cal: 5, com: 'Detectó el falso contacto en minutos.', resp: 'Gracias Carlos.', wCal: 5, wCom: 'Cliente frecuente muy confiable.' },
      { c: 'laura@test.com', w: 'raul@test.com', titulo: 'Mantenimiento de calentador solar', cat: 'Plomería', col: 'San Francisco', cal: 5, com: 'Cambió empaques y limpió tubos.', resp: 'Para servirte Laura.', wCal: 5, wCom: 'Muy puntual.' },
      { c: 'fernando@test.com', w: 'daniel.ac@test.com', titulo: 'Recarga de gas refrigerante R410A', cat: 'Aire Acondicionado y Refrigeración', col: 'El Tepeyac', cal: 5, com: 'Resolvió la fuga antes de recargar.', resp: 'Gracias Fernando.', wCal: 5, wCom: 'Muy respetuoso.' },
      { c: 'alejandro@test.com', w: 'sergio@test.com', titulo: 'Colocación de portero eléctrico', cat: 'Electricidad', col: 'Centro', cal: 5, com: 'Funciona perfecto en los dos pisos.', resp: 'Gracias Alejandro.', wCal: 5, wCom: 'Excelente.' },
    ];

    for (const sp of completedSpecs) {
      const cid = clientIds[sp.c];
      const wid = workerIds[sp.w];
      const jRes = await client.query(`
        INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, presupuesto_min, presupuesto_max, nivel_precio, urgencia, estado)
        VALUES ($1, $2, $3, $4, $5, 600, 1800, 'moderado', 'esta_semana', 'finalizada')
        RETURNING id
      `, [cid, sp.titulo, `${sp.titulo} en colonia ${sp.col}.`, sp.cat, sp.col]);
      const jid = jRes.rows[0].id;

      await client.query(`
        INSERT INTO applications (job_id, worker_id, precio, tiempo_est, mensaje, estado)
        VALUES ($1, $2, 1100, '1 día', 'Trabajo completado satisfactoriamente.', 'aceptada')
      `, [jid, wid]);

      await client.query(`
        INSERT INTO reviews (job_id, autor_id, receptor_id, calificacion, comentario, respuesta)
        VALUES
          ($1, $2, $3, $4, $5, $6),
          ($1, $3, $2, $7, $8, NULL)
      `, [jid, cid, wid, sp.cal, sp.com, sp.resp, sp.wCal, sp.wCom]);
    }

    console.log('🌱 Agregando favoritos de práctica...');
    const favPairs = [
      ['cliente@mischambitas.mx', 'trabajador@mischambitas.mx'],
      ['cliente@mischambitas.mx', 'pedro@test.com'],
      ['cliente@mischambitas.mx', 'daniel.ac@test.com'],
      ['cliente@mischambitas.mx', 'jorge.cerrajero@test.com'],
      ['carlos@test.com', 'juan@test.com'],
      ['carlos@test.com', 'pedro@test.com'],
      ['laura@test.com', 'maria@test.com'],
      ['laura@test.com', 'luis@test.com'],
      ['elena@test.com', 'ana@test.com'],
      ['fernando@test.com', 'sofia@test.com'],
      ['carmen@test.com', 'trabajador@mischambitas.mx'],
      ['veronica@test.com', 'daniel.ac@test.com'],
    ];
    for (const [ce, we] of favPairs) {
      await client.query(
        'INSERT INTO favorites (user_id, worker_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [clientIds[ce], workerIds[we]]
      );
    }

    console.log('🌱 Recalculando estadísticas derivadas reales...');
    await client.query(`
      UPDATE jobs j SET postulaciones = COALESCE(sub.cnt, 0)
      FROM (SELECT job_id, COUNT(*)::int AS cnt FROM applications GROUP BY job_id) sub
      WHERE j.id = sub.job_id
    `);

    await client.query(`
      UPDATE worker_profiles wp SET
        calificacion_promedio = COALESCE(sub.prom, 0),
        total_resenas = COALESCE(sub.tot, 0)
      FROM (
        SELECT receptor_id, ROUND(AVG(calificacion)::numeric, 2) AS prom, COUNT(*)::int AS tot
        FROM reviews GROUP BY receptor_id
      ) sub
      WHERE wp.user_id = sub.receptor_id
    `);

    await client.query(`
      UPDATE client_profiles cp SET
        calificacion_promedio = COALESCE(rsub.prom, 0),
        total_resenas = COALESCE(rsub.tot, 0),
        trabajos_publicados = COALESCE(jsub.pub, 0),
        trabajadores_contratados = COALESCE(jsub.cont, 0),
        tasa_finalizacion = CASE WHEN COALESCE(jsub.cerr, 0) > 0
          THEN ROUND((jsub.fin::numeric / jsub.cerr::numeric) * 100)
          ELSE 100 END
      FROM (
        SELECT cliente_id,
               COUNT(*)::int AS pub,
               COUNT(*) FILTER (WHERE estado IN ('en_proceso','finalizada'))::int AS cont,
               COUNT(*) FILTER (WHERE estado = 'finalizada')::int AS fin,
               COUNT(*) FILTER (WHERE estado IN ('finalizada','cancelada'))::int AS cerr
        FROM jobs GROUP BY cliente_id
      ) jsub
      LEFT JOIN (
        SELECT receptor_id, ROUND(AVG(calificacion)::numeric, 2) AS prom, COUNT(*)::int AS tot
        FROM reviews GROUP BY receptor_id
      ) rsub ON rsub.receptor_id = jsub.cliente_id
      WHERE cp.user_id = jsub.cliente_id
    `);

    console.log('🌱 Creando administradores, verificaciones de identidad y reportes...');
    const adminMainRes = await client.query(`
      INSERT INTO users (nombre, email, password_hash, rol, telefono, verificado)
      VALUES ('Administrador Tlapa', 'admin@mischambitas.mx', $1, 'admin', '7570000001', true)
      RETURNING id
    `, [hash]);
    const adminMainId = adminMainRes.rows[0].id;

    await client.query(`
      INSERT INTO users (nombre, email, password_hash, rol, telefono, verificado)
      VALUES ('Administrador Mis Chambitas', 'admin@test.com', $1, 'admin', '7570000000', true)
    `, [hash]);

    await client.query(`
      INSERT INTO identity_verifications (
        user_id, tipo_documento, numero_documento, documento_frontal_url, documento_posterior_url,
        estado, observaciones, admin_id, reviewed_at
      ) VALUES
        ($1, 'INE', 'INE-GRO-00921', 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=500', 'https://images.unsplash.com/photo-1554224154-26032ffc0d07?w=500', 'pendiente', NULL, NULL, NULL),
        ($2, 'INE', 'INE-GRO-01142', 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=500', NULL, 'pendiente', NULL, NULL, NULL),
        ($3, 'Licencia', 'LIC-GRO-4410', 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=500', NULL, 'pendiente', NULL, NULL, NULL),
        ($4, 'INE', 'INE-GRO-02210', 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=500', NULL, 'pendiente', NULL, NULL, NULL),
        ($5, 'INE', 'INE-GRO-00104', 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=500', NULL, 'aprobada', 'Documento legible y vigente.', $7, NOW()),
        ($6, 'Comprobante de domicilio', 'CFE-8812', 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=500', NULL, 'rechazada', 'Imagen borrosa; favor de volver a enviar.', $7, NOW())
    `, [
      workerIds['tomas@test.com'],
      workerIds['fidel@test.com'],
      workerIds['saul@test.com'],
      clientIds['lucia@test.com'],
      workerIds['trabajador@mischambitas.mx'],
      clientIds['marisol@test.com'],
      adminMainId,
    ]);

    await client.query(`
      INSERT INTO user_reports (
        reportante_id, reportado_id, job_id, motivo, descripcion,
        estado, resolucion, admin_id, resolved_at
      ) VALUES
        ($1, $2, $3, 'Incumplimiento de horario', 'El trabajador reprogramó dos veces la visita sin avisar con anticipación.', 'pendiente', NULL, NULL, NULL),
        ($4, $5, $6, 'Posible cobro extra no acordado', 'Se pidió anticipo antes de revisar el trabajo sin haberlo especificado.', 'pendiente', NULL, NULL, NULL),
        ($7, $8, NULL, 'Perfil o información falsa', 'El teléfono registrado no corresponde al nombre publicado.', 'pendiente', NULL, NULL, NULL),
        ($9, $10, NULL, 'Comportamiento inadecuado u ofensivo', 'Mensajes poco respetuosos durante la negociación del presupuesto.', 'en_revision', 'En seguimiento con ambas partes.', $13, NULL),
        ($11, $12, $14, 'Duda sobre presupuesto', 'Se aclaró el alcance del trabajo y el costo de los materiales por separado.', 'resuelto', 'Ambas partes acordaron el presupuesto actualizado.', $13, NOW())
    `, [
      clientIds['carlos@test.com'], workerIds['tomas@test.com'], jobByKey['j_carlos_1'],
      clientIds['elena@test.com'], workerIds['raul.c@test.com'], jobByKey['j_elena_proc'],
      workerIds['pedro@test.com'], clientIds['rebeca@test.com'],
      clientIds['adolfo@test.com'], workerIds['noe@test.com'],
      clientIds['laura@test.com'], workerIds['luis@test.com'],
      adminMainId,
      jobByKey['j_laura_loseta'],
    ]);

    await client.query('COMMIT');
    console.log('✅ Base de datos poblada con éxito:');
    console.log(`   - 12 categorías, ${clientsData.length} clientes, ${workersData.length} trabajadores, 2 admins`);
    console.log('   - Cuentas principales (Password para todas: Test1234!):');
    console.log('     📱 iPhone 17 Pro Max (Cliente):    cliente@mischambitas.mx');
    console.log('     📱 iPhone 16 Pro Max (Trabajador): trabajador@mischambitas.mx');
    console.log('     💻 MacBook (Administrador):        admin@mischambitas.mx  (y admin@test.com)');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error en seed:', err.message);
    throw err;
  } finally {
    client.release();
  }

  await ensureExtraReviews({ closePool: false });

  if (closePool) {
    await pool.end();
  }
}

if (require.main === module) {
  runSeed({ closePool: true }).catch(() => process.exit(1));
}

module.exports = { runSeed };
