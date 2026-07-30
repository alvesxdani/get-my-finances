import React from 'react';
import { PeopleScreen } from '@/features/people/PeopleScreen';
import { useAppData } from '@/shared/context/AppDataContext';

export default function People() {
  const { people, peopleLoading, addPerson, updatePerson, deletePerson } = useAppData();

  return (
    <PeopleScreen
      people={people}
      loading={peopleLoading}
      onAddPerson={addPerson}
      onUpdatePerson={updatePerson}
      onDeletePerson={deletePerson}
    />
  );
}
