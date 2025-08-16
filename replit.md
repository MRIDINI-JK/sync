# Overview

This project is a distributed mobile audio synchronization system for parties, designed to create a surround sound experience using multiple smartphones as speakers without external hardware. The application consists of a React frontend (built with TypeScript and Vite) and an Express.js backend with WebSocket support for real-time audio synchronization across devices.

The system allows one device to act as a controller (main device) while other smartphones join as participants, creating a distributed audio network similar to Dolby Atmos. Devices can be positioned in a virtual grid to simulate surround sound placement, with synchronized playback, volume control, and latency management across all connected devices.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript, bundled using Vite
- **UI Components**: shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **State Management**: TanStack Query for server state and React hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: WebSocket hooks for device synchronization

## Backend Architecture
- **Server Framework**: Express.js with TypeScript
- **Real-time Communication**: WebSocket Server (ws library) for audio synchronization
- **Data Storage**: In-memory storage with interface for future database integration
- **Development Setup**: Custom Vite integration for development mode with HMR

## Core Components
- **Controller Page**: Main device interface for session management, device grid positioning, and audio controls
- **Participant Page**: Mobile device interface for joining sessions and receiving audio sync commands
- **Audio Sync Manager**: WebSocket-based system for coordinating playback across devices
- **Device Grid System**: Visual interface for positioning devices in surround sound configuration

## Data Models
- **Devices**: Track connected phones with position, volume, mute status, and connection state
- **Sessions**: Manage audio sync sessions with current track, playbook state, and timing
- **Tracks**: Audio file metadata including duration and file paths
- **Sync Events**: Log synchronization events and latency measurements for performance monitoring

## WebSocket Communication
- **Message Types**: Device connection/disconnection, position assignment, audio control commands (play/pause/seek), volume changes, and sync events
- **Session Management**: Broadcast system to send commands to all devices in a session
- **Latency Handling**: Built-in latency measurement and compensation for synchronized playback

## Development Features
- **Hot Module Replacement**: Vite integration for fast development iteration
- **Type Safety**: Full TypeScript coverage across frontend and backend
- **Component Library**: Comprehensive UI components for consistent design
- **Error Handling**: Runtime error overlays and proper error boundaries

# External Dependencies

## Core Technologies
- **Node.js Runtime**: ESM module support with TypeScript compilation
- **React Ecosystem**: React 18, React DOM, React Query for data fetching
- **Build Tools**: Vite for frontend bundling, ESBuild for backend compilation

## Database & ORM
- **Drizzle ORM**: PostgreSQL integration with schema definitions and migrations
- **Neon Database**: Serverless PostgreSQL provider (@neondatabase/serverless)
- **Database Configuration**: Prepared for PostgreSQL with connection pooling

## UI Framework
- **Radix UI**: Comprehensive primitive components for accessibility
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens
- **shadcn/ui**: Pre-built component library built on Radix primitives
- **Font Awesome**: Icon library for UI elements

## Real-time & Networking
- **WebSocket (ws)**: Native WebSocket implementation for real-time communication
- **Connect PG Simple**: PostgreSQL session store for future session persistence

## Development Tools
- **TypeScript**: Full type safety across the application
- **Replit Integration**: Development environment plugins and tooling
- **Date-fns**: Date manipulation utilities
- **Class Variance Authority**: Type-safe variant handling for components

## Audio Processing (Future Integration)
- **Preparation for VLC Integration**: Planned python-vlc integration for local audio playback
- **Free Music APIs**: Planned integration with Jamendo API and open-source streaming services