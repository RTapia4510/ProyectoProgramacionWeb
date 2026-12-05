# Sistema de Gestión de Trabajos de Fin de Carrera (TFC)

Aplicación web integral para la gestión académica y administrativa de Trabajos de Fin de Carrera (TFC), desarrollada con **React + Vite** en el frontend y **Node.js + Express + Sequelize** en el backend.

---

## Arquitectura del Proyecto

```text
ProyectoProgramacionWeb/
├── app/                        # Frontend (React + Vite + React Router + Bootstrap 5)
│   └── src/
│       ├── components/         # Componentes reutilizables (UI, Layout, WorkDetailPanels)
│       ├── context/            # Estado global de la aplicación (AppContext.jsx)
│       ├── data/               # Catálogos y datos semilla (seed.js)
│       ├── pages/              # Vistas por rol (public, student, advisor, admin, shared)
│       └── services/           # Lógica de negocio, reglas de dominio y cliente API
│           ├── authService.js
│           ├── trabajosService.js
│           ├── seguimientoService.js
│           ├── trabajos.api.js
│           ├── domain.js
│           └── dates.js
└── api/                        # Backend REST (Node.js + Express + Sequelize)
    └── src/
        ├── config/             # Configuración de base de datos
        ├── controllers/        # Controladores HTTP por módulo
        ├── models/             # Modelos Sequelize y asociaciones
        └── routes/             # Definición de endpoints REST

Funcionalidades Principales por Rol
Estudiante: Registro y edición de ficha de trabajo con autoguardado de borrador (HU-2), gestión de integrantes de equipo, búsqueda y solicitud de asesor, entrega de avances por versión y seguimiento de retroalimentación y sustentación.

Asesor: Gestión de perfil y líneas de investigación, evaluación de solicitudes de asesoría, revisión y observación de entregables.

Coordinación (Admin): Validación de asesores y cupos, supervisión general de trabajos y programación de sustentaciones, jurados y actas.
Requisitos Previos
    Node.js 18 o superior
    Base de datos configurada según api/.env (o ejecución del frontend en modo demostración con respaldo local)
Instalación y Ejecución Local
1. API (/api)
    cd api
    npm install
    npm run dev
2. Frontend (/app)
    cd app
    npm install
    npm run dev
La aplicación estará disponible en http://localhost:5173.

Cuentas de Prueba (Modo Demostración)
Contraseña general para todas las cuentas semilla: Demo1234

Estudiante (con trabajo activo):	Rosa Elena Quispe	rquispe@aloe.ulima.edu.pe
Estudiante (sin trabajo registrado):	Lucero Paredes	lparedes@aloe.ulima.edu.pe
Asesor:	Dra. Mariela Quispe	mquispe@ulima.edu.pe
Coordinación (Admin):	Carmen Rosa Velásquez	cvelasquez@ulima.edu.pe

Flujo de Trabajo Git
Rama principal estable: main

Desarrollo por historias de usuario en ramas dedicadas, revisadas e integradas mediante Pull Requests.