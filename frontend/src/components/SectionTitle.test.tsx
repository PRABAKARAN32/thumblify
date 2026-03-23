import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import SectionTitle from './SectionTitle';

describe('SectionTitle', () => {
  it('renders all provided text props', () => {
    render(
      <SectionTitle
        text1="Label"
        text2="Main heading"
        text3="Supporting description"
      />,
    );

    expect(screen.getByText('Label')).toBeInTheDocument();
    expect(screen.getByText('Main heading')).toBeInTheDocument();
    expect(screen.getByText('Supporting description')).toBeInTheDocument();
  });
});
