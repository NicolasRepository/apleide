import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DEFAULT_ACCESSIBILITY } from '@/lib/types';
import { AccessibilityPanel } from './AccessibilityPanel';

// Abre o popover de configurações e retorna o spy de onSettingsChange.
function openPanel(onSettingsChange = vi.fn()) {
  render(
    <AccessibilityPanel settings={DEFAULT_ACCESSIBILITY} onSettingsChange={onSettingsChange} />
  );
  fireEvent.click(screen.getByLabelText('Configurações de acessibilidade'));
  return onSettingsChange;
}

describe('AccessibilityPanel — Tamanho dos Elementos', () => {
  it('não renderiza mais os botões PC/Lousa', () => {
    openPanel();
    expect(screen.queryByText('🖥️ PC')).toBeNull();
    expect(screen.queryByText('📋 Lousa')).toBeNull();
  });

  it('renderiza o controle de escala (slider + campo numérico) rotulado em português', () => {
    openPanel();
    expect(screen.getByText('Tamanho dos Elementos')).toBeInTheDocument();
    expect(screen.getByLabelText('Tamanho dos elementos')).toBeInTheDocument();
    expect(screen.getByLabelText('Tamanho dos elementos em porcentagem')).toBeInTheDocument();
    // Padrão 100%.
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('mover o slider chama onSettingsChange com o novo elementScale', () => {
    const onChange = openPanel();
    fireEvent.change(screen.getByLabelText('Tamanho dos elementos'), { target: { value: '150' } });
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ elementScale: 150 })
    );
  });

  it('digitar um número e confirmar (blur) atualiza o elementScale', () => {
    const onChange = openPanel();
    const number = screen.getByLabelText('Tamanho dos elementos em porcentagem');
    fireEvent.change(number, { target: { value: '200' } });
    fireEvent.blur(number);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ elementScale: 200 })
    );
  });

  it('entrada acima do limite é clampada para 300', () => {
    const onChange = openPanel();
    const number = screen.getByLabelText('Tamanho dos elementos em porcentagem');
    fireEvent.change(number, { target: { value: '999' } });
    fireEvent.blur(number);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ elementScale: 300 })
    );
  });

  it('entrada abaixo do limite é clampada para 10', () => {
    const onChange = openPanel();
    const number = screen.getByLabelText('Tamanho dos elementos em porcentagem');
    fireEvent.change(number, { target: { value: '0' } });
    fireEvent.blur(number);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ elementScale: 10 })
    );
  });

  it('entrada vazia/ inválida não produz NaN: cai no padrão 100', () => {
    const onChange = openPanel();
    const number = screen.getByLabelText('Tamanho dos elementos em porcentagem');
    fireEvent.change(number, { target: { value: '' } });
    fireEvent.blur(number);
    const lastCall = onChange.mock.calls.at(-1)?.[0];
    expect(lastCall.elementScale).toBe(100);
    expect(Number.isNaN(lastCall.elementScale)).toBe(false);
  });
});
