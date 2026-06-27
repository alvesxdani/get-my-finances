import React from 'react';
import { PeopleScreen } from '@/features/people/PeopleScreen';
import { useAppData } from '@/shared/context/AppDataContext';
import { getTotalOwed } from '@/features/expenses/utils/splitCalc';

export default function People() {
  const { people, expenses, peopleLoading, addPerson, updatePerson, deletePerson } = useAppData();
  const owedMap = getTotalOwed(expenses);

  return (
    <PeopleScreen
      people={people}
      owedMap={owedMap}
      loading={peopleLoading}
      onAddPerson={addPerson}
      onUpdatePerson={updatePerson}
      onDeletePerson={deletePerson}
    />
  );
}
