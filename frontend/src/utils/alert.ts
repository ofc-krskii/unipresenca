import Swal from 'sweetalert2';

/**
 * Modern custom registration success alert (eliminates generic SweetAlert look)
 */
export async function showRegistrationSuccessAlert(data: {
  name: string;
  email: string;
  departmentName: string;
  departmentCode: string;
}): Promise<void> {
  await Swal.fire({
    buttonsStyling: false,
    showConfirmButton: true,
    confirmButtonText: 'Ir para a Tela de Login →',
    allowOutsideClick: false,
    allowEscapeKey: false,
    width: '500px',
    padding: '2.25rem 2rem',
    background: '#FFFFFF',
    backdrop: 'rgba(15, 23, 42, 0.65)',
    customClass: {
      popup: 'rounded-3xl shadow-2xl border border-slate-100 font-["Inter"] text-center',
      confirmButton: 'w-full py-3.5 px-6 rounded-xl bg-[#123B72] hover:bg-[#0B2548] text-white font-semibold text-xs shadow-lg shadow-blue-900/25 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2',
      actions: 'w-full mt-4',
    },
    html: `
      <div style="font-family: 'Inter', sans-serif;">
        <!-- Top Icon with Emerald Gradient & Soft Glow -->
        <div style="display: flex; justify-content: center; margin-bottom: 1.25rem;">
          <div style="width: 4.5rem; height: 4.5rem; border-radius: 1.25rem; background: linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%); border: 1px solid #A7F3D0; display: flex; align-items: center; justify-content: center; box-shadow: 0 12px 24px -6px rgba(16, 185, 129, 0.3);">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
        </div>

        <!-- Sleek Status Pill -->
        <div style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.35rem 0.85rem; border-radius: 9999px; background: #ECFDF5; border: 1px solid #A7F3D0; color: #065F46; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.75rem;">
          <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #10B981;"></span>
          Registo de Coordenador Concluído
        </div>

        <!-- Title & Explanatory Text -->
        <h3 style="font-family: 'Poppins', sans-serif; font-size: 1.35rem; font-weight: 800; color: #14213D; margin: 0 0 0.5rem 0; letter-spacing: -0.02em;">
          Conta Criada com Sucesso!
        </h3>
        <p style="font-size: 0.78rem; color: #64748B; margin: 0 auto 1.25rem auto; line-height: 1.5; max-width: 380px;">
          A sua unidade académica e utilizador administrativo foram registados. Por motivos de segurança, o formulário foi <strong>zerado</strong> e o auto-login está desativado.
        </p>

        <!-- Department & Coordinator Details Card -->
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 1rem; padding: 0.9rem 1.1rem; text-align: left; font-size: 0.75rem; margin-bottom: 0.5rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.5rem; margin-bottom: 0.5rem; border-bottom: 1px solid #EDF2F7;">
            <span style="color: #64748B; font-weight: 500;">Coordenador:</span>
            <span style="color: #0F172A; font-weight: 700;">${data.name}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.5rem; margin-bottom: 0.5rem; border-bottom: 1px solid #EDF2F7;">
            <span style="color: #64748B; font-weight: 500;">E-mail:</span>
            <span style="color: #0F172A; font-family: monospace; font-weight: 600;">${data.email}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.5rem; margin-bottom: 0.5rem; border-bottom: 1px solid #EDF2F7;">
            <span style="color: #64748B; font-weight: 500;">Departamento:</span>
            <span style="color: #0F172A; font-weight: 700;">${data.departmentName}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="color: #64748B; font-weight: 500;">Código / Sigla:</span>
            <span style="background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE; font-weight: 700; font-family: monospace; padding: 2px 8px; border-radius: 6px; font-size: 0.72rem;">
              ${data.departmentCode}
            </span>
          </div>
        </div>
      </div>
    `,
  });
}

/**
 * Modern custom logout confirmation dialog
 */
export async function confirmLogoutDialog(): Promise<boolean> {
  const result = await Swal.fire({
    buttonsStyling: false,
    showCancelButton: true,
    confirmButtonText: 'Sim, Terminar Sessão',
    cancelButtonText: 'Cancelar',
    reverseButtons: true,
    width: '440px',
    padding: '2rem 1.75rem',
    background: '#FFFFFF',
    backdrop: 'rgba(15, 23, 42, 0.65)',
    customClass: {
      popup: 'rounded-3xl shadow-2xl border border-slate-100 font-["Inter"] text-center',
      confirmButton: 'py-2.5 px-5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-xs shadow-md shadow-rose-600/25 transition-all duration-200 cursor-pointer',
      cancelButton: 'py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-all duration-200 cursor-pointer mr-3',
      actions: 'flex justify-center items-center gap-2 mt-4',
    },
    html: `
      <div style="font-family: 'Inter', sans-serif;">
        <!-- Top Icon with Rose Glow -->
        <div style="display: flex; justify-content: center; margin-bottom: 1.25rem;">
          <div style="width: 4.25rem; height: 4.25rem; border-radius: 1.25rem; background: linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%); border: 1px solid #FECACA; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 20px -5px rgba(220, 38, 38, 0.25);">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#DC2626" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
          </div>
        </div>

        <div style="display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.3rem 0.75rem; border-radius: 9999px; background: #FEF2F2; border: 1px solid #FECACA; color: #991B1B; font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.6rem;">
          Segurança da Sessão
        </div>

        <h3 style="font-family: 'Poppins', sans-serif; font-size: 1.25rem; font-weight: 800; color: #14213D; margin: 0 0 0.5rem 0;">
          Terminar Sessão?
        </h3>
        <p style="font-size: 0.78rem; color: #64748B; margin: 0 auto; line-height: 1.5; max-width: 320px;">
          Tem a certeza que deseja sair da plataforma universitária UniPresença? Para voltar a aceder, terá de introduzir as suas credenciais.
        </p>
      </div>
    `,
  });

  return result.isConfirmed;
}

/**
 * Modern toast feedback
 */
export function showLogoutToast() {
  Swal.fire({
    toast: true,
    position: 'top-end',
    icon: 'success',
    title: 'Sessão terminada com sucesso',
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true,
    background: '#FFFFFF',
    customClass: {
      popup: 'rounded-2xl shadow-xl border border-slate-100 font-["Inter"] text-xs font-medium',
    },
  });
}
