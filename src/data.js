/* ==========================================================================
   Hiperfoco — Colecciones demo iniciales (respaldo sin conexión)
   --------------------------------------------------------------------------
   En producción los fotógrafos y colecciones se cargan en vivo desde
   Vercel + Supabase (`/api/catalog` -> `hiperfoco_creators` y
   `hiperfoco_collections`).

   Estas 4 series con fotografía local actúan únicamente como espacios demo
   transitorios (`isDemo: true`) cuando el navegador no tiene red; en vivo
   se retiran automáticamente conforme se publican series reales de la
   comunidad.
   ========================================================================== */

const HIPERFOCO = {
  fotografos: [
    {
      id: "guillermo-aguirre",
      nombre: "Guillermo Aguirre",
      alias: "Guillermo AC",
      bio: "Fotógrafo urbano. Camina la ciudad como quien relee un libro viejo: buscando lo que ya pasó desapercibido.",
      email: "",
      web: "",
      instagram: "guillermoaguirre",
      isDemo: true,
      colecciones: [
        {
          id: "calles-con-historia",
          titulo: "Calles con historia",
          anio: 2024,
          featured: true,
          isDemo: true,
          narrativa: "Esta colección captura la esencia de calles llenas de historia. Cada imagen refleja no solo un ambiente único, sino los fragmentos de vida que transitan por esos lugares. Se trata de un recorrido por rincones icónicos y desconocidos, inmortalizando los recuerdos que esas calles guardan en sus adoquines y fachadas.",
          tecnica: "Fotografía documental a pie de calle, 35 mm, luz natural y tomas a mano sin trípode. Se prioriza el encuadre disponible: la calle no se detiene para posar.",
          inspiracion: "Hay tantos lugares que quisiera volver a visitar, no por su belleza sino por lo que cuentan.",
          portada: "./src/img/20240801_142239.jpg",
          fotos: ["./src/img/20240801_142239.jpg"]
        }
      ]
    },
    {
      id: "diana-garcia",
      nombre: "Diana García",
      alias: "Diana",
      bio: "Fotógrafa por encargo del aburrimiento y las urgencias creativas. Trabaja por proyectos cortos e intensos.",
      email: "",
      web: "",
      instagram: "dianagarcia.foto",
      isDemo: true,
      colecciones: [
        {
          id: "10-dias",
          titulo: "10 días",
          anio: 2025,
          featured: true,
          isDemo: true,
          narrativa: "Un experimento de urgencia: fotografiar sin descanso durante diez días seguidos, uno por cada canción que hizo falta para sostener el ánimo. El resultado es un diario visual de lo que pasa cuando la disciplina y la emoción se obligan a convivir.",
          tecnica: "Una foto diaria, sin edición posterior más que el recorte. Calendario fijo, sin excepciones: lo que el día dio, eso quedó.",
          inspiracion: "Me inspiré en Fred Again.., si él pudo hacer un álbum en 10 días. ¿Por qué yo no una colección?",
          portada: "./src/img/20250406_175626.jpg",
          fotos: ["./src/img/20250406_175626.jpg"]
        }
      ]
    },
    {
      id: "lott-campuzano",
      nombre: "Lott Campuzano",
      alias: "Lott",
      bio: "Creador de Hiperfoco y fotógrafo amateur de lo improbable: luz rara, reflejos, y todo aquello que la cámara ve antes que el ojo.",
      email: "",
      web: "",
      instagram: "Lott_Campuzano",
      isDemo: true,
      colecciones: [
        {
          id: "no-crei-que-existieras",
          titulo: "No creí que existieras",
          anio: 2025,
          featured: true,
          isDemo: true,
          narrativa: "Una colección sobre fenómenos que parecen trucos: nubes que se rompen en el instante exacto, reflejos que duplican la escena, colores que no deberían convivir. La fotografía como prueba de que lo extraño existe, aunque dure un segundo.",
          tecnica: "Larga exposición nocturna y experimentos con reflejos. Procesado mínimo: lo importante es lo que ya estaba enfrente del lente.",
          inspiracion: "Mi amor por la ciencia no me permitía creer, pero la ciencia sabía algo que yo no.",
          portada: "./src/img/20250405_182436 (2).jpg",
          fotos: ["./src/img/20250405_182436 (2).jpg"]
        }
      ]
    },
    {
      id: "alejandra-avendano",
      nombre: "Alejandra Avendaño",
      alias: "Alejandra",
      bio: "Fotógrafa de memoria: retratos, objetos heredados y lugares que ya no están pero siguen habitando a alguien.",
      email: "",
      web: "",
      instagram: "ale.avendano",
      isDemo: true,
      colecciones: [
        {
          id: "no-te-olvides-de-mi",
          titulo: "No te olvides de mí",
          anio: 2024,
          featured: true,
          isDemo: true,
          narrativa: "Un archivo de personas y cosas que estaban a punto de ser olvidadas: retratos de mayores, cartas guardadas, habitaciones congeladas en el tiempo. Esta colección es una forma de escuchar a quienes ya no pueden contar su propia historia.",
          tecnica: "Retrato con luz de ventana, film y digital mezclados. Sin posing: la cámara entra cuando el silencio ya se hizo costumbre.",
          inspiracion: "Estas no son solo fotografías, son la historia de quien no pudo contarla.",
          portada: "./src/img/20240920_115804.jpg",
          fotos: ["./src/img/20240920_115804.jpg"]
        }
      ]
    }
  ]
};
