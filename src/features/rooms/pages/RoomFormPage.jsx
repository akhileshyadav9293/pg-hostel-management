import { Navigate, useParams } from 'react-router-dom';

import { RoomForm } from '../components/RoomForm';
import { RoomsBedsHeader } from '../components/RoomsBedsHeader';
import { useRoomManagementStore } from '../store/roomManagementStore';

export function RoomFormPage() {
  const { roomId } = useParams();
  const room = useRoomManagementStore((state) => roomId ? state.rooms.find((item) => item.id === roomId) : null);
  if (roomId && !room) return <Navigate replace to="/404" />;
  return <div className="mx-auto max-w-5xl space-y-6"><RoomsBedsHeader description="Room hierarchy, capacity, pricing and facilities." title={room ? `Edit Room ${room.number}` : 'Add Room'} /><RoomForm room={room} /></div>;
}
