import React from 'react';
import { CardsScreen } from '@/features/cards/CardsScreen';
import { useAppData } from '@/shared/context/AppDataContext';

export default function Cards() {
  const { cards, expenses, cardsLoading, addCard, deleteCard } = useAppData();
  return <CardsScreen cards={cards} expenses={expenses} loading={cardsLoading} onAddCard={addCard} onDeleteCard={deleteCard} />;
}
