import ModulePlaceholder from '../components/common/ModulePlaceholder.jsx';

export default function UsuariosPage() {
  return (
    <ModulePlaceholder
      code="RF-12"
      sprint="Sprint 1"
      title="Gestión de Usuarios (Solo Administrador)"
      description="Alta, edición y desactivación lógica de cuentas de administrador y cajero. Acceso restringido a rol administrador (HTTP 403 para cajero)."
    />
  );
}
