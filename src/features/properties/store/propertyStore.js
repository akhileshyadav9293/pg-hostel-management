import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { propertyDemoData } from '../data/propertyDemoData';
import { nextPropertyCode, uniquePropertyId } from '../services/propertyService';
import { slug } from '../utils/propertyUtils';

function timestamp() {
  return new Date().toISOString();
}

function activity(title, description, type = 'updated') {
  return {
    id: `activity-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    description,
    type,
    at: timestamp(),
    by: 'Aarav Mehta',
  };
}

function normalizedProperty(input, existing) {
  const occupiedBeds = existing?.occupiedBeds ?? 0;
  const totalBeds = Number(input.totalBeds) || 0;
  const safeOccupied = Math.min(totalBeds, occupiedBeds);

  return {
    ...(existing ?? {}),
    ...input,
    totalRooms: Number(input.totalRooms) || 0,
    buildingsCount: Number(input.buildingsCount) || 0,
    floors: Number(input.floors) || 0,
    totalBeds,
    occupiedBeds: safeOccupied,
    availableBeds: Math.max(0, totalBeds - safeOccupied),
    occupancyRate: totalBeds ? (safeOccupied / totalBeds) * 100 : 0,
    maxCapacity: Number(input.maxCapacity) || totalBeds,
    defaultRent: Number(input.defaultRent) || 0,
    securityDeposit: Number(input.securityDeposit) || 0,
    bookingAmount: Number(input.bookingAmount) || 0,
    latePaymentFee: Number(input.latePaymentFee) || 0,
    rentDueDate: Number(input.rentDueDate) || 5,
    electricityCharges: Number(input.electricityCharges) || 0,
    maintenanceCharges: Number(input.maintenanceCharges) || 0,
  };
}

function recalculateFinancials(property) {
  const existing = property.financials ?? {};
  const monthlyRevenue = property.occupiedBeds * property.defaultRent;
  const pendingRent = existing.pendingRent ?? 0;
  const rentCollected = Math.max(0, monthlyRevenue - pendingRent);
  const expenses = existing.expenses ?? 0;
  return {
    monthlyRevenue,
    rentCollected,
    pendingRent,
    securityDepositCollected: existing.securityDepositCollected ?? property.occupiedBeds * property.securityDeposit,
    expenses,
    netIncome: rentCollected - expenses,
    history: existing.history ?? Array.from({ length: 6 }, (_, index) => ({
      month: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][index],
      income: Math.round(monthlyRevenue * (0.85 + index * 0.03)),
      expenses,
    })),
  };
}

const newPropertyCollections = () => ({
  buildings: [],
  rooms: [],
  residents: [],
  bookings: [],
  documents: [],
});

export const usePropertyStore = create(
  persist(
    (set, get) => ({
      properties: propertyDemoData,
      addProperty(input, isDraft = false) {
        const properties = get().properties;
        const id = uniquePropertyId(input.name, properties);
        const property = normalizedProperty(
          {
            ...input,
            id,
            code: input.code || nextPropertyCode(properties),
            status: isDraft ? 'Draft' : input.status,
          },
          {
            ...newPropertyCollections(),
            occupiedBeds: 0,
            financials: {},
          },
        );
        property.financials = recalculateFinancials(property);
        property.activities = [
          activity(isDraft ? 'Property draft saved' : 'Property created', `${property.name} was added to the portfolio.`, 'created'),
        ];
        property.createdAt = timestamp();
        property.updatedAt = timestamp();

        set({ properties: [...properties, property] });
        return property;
      },
      updateProperty(id, input) {
        const existing = get().getPropertyById(id);
        if (!existing) return null;
        const property = normalizedProperty(input, existing);
        property.status = existing.status === 'Draft' && input.status === existing.status ? 'Draft' : input.status;
        property.financials = recalculateFinancials(property);
        property.activities = [
          activity('Property updated', 'Profile, pricing or configuration information was updated.'),
          ...(existing.activities ?? []),
        ];
        property.updatedAt = timestamp();
        set({
          properties: get().properties.map((item) => (item.id === id ? property : item)),
        });
        return property;
      },
      deleteProperty(id) {
        const property = get().getPropertyById(id);
        if (!property) return { ok: false, reason: 'Property not found.' };
        if (
          (property.occupiedBeds ?? 0) > 0 ||
          (property.residents ?? []).some((resident) => resident.status === 'Active')
        ) {
          return {
            ok: false,
            reason: 'This property has occupied beds or active residents. Deactivate it after those records are cleared.',
          };
        }
        set({ properties: get().properties.filter((item) => item.id !== id) });
        return { ok: true };
      },
      duplicateProperty(id) {
        const source = get().getPropertyById(id);
        if (!source) return null;
        const properties = get().properties;
        const copyNumber = properties.filter((property) => property.id.startsWith(`${source.id}-copy`)).length + 1;
        const copy = normalizedProperty(
          {
            ...source,
            ...newPropertyCollections(),
            financials: {},
            id: `${slug(source.name)}-copy-${copyNumber}-${Date.now().toString(36)}`,
            name: `${source.name} (Copy ${copyNumber})`,
            code: nextPropertyCode(properties),
            status: 'Draft',
            occupiedBeds: 0,
          },
          {
            ...newPropertyCollections(),
            occupiedBeds: 0,
            financials: {},
          },
        );
        copy.financials = recalculateFinancials(copy);
        copy.activities = [
          activity('Property duplicated', `Copied from ${source.name}.`, 'created'),
        ];
        copy.createdAt = timestamp();
        copy.updatedAt = timestamp();
        set({ properties: [...properties, copy] });
        return copy;
      },
      togglePropertyStatus(id) {
        const property = get().getPropertyById(id);
        if (!property) return null;
        const status = property.status === 'Active' ? 'Inactive' : 'Active';
        const updated = {
          ...property,
          status,
          updatedAt: timestamp(),
          activities: [
            activity(`Property ${status.toLowerCase()}`, `Status changed from ${property.status} to ${status}.`, 'status'),
            ...(property.activities ?? []),
          ],
        };
        set({ properties: get().properties.map((item) => (item.id === id ? updated : item)) });
        return updated;
      },
      addDocument(propertyId, document) {
        const property = get().getPropertyById(propertyId);
        if (!property) return false;
        const next = {
          ...property,
          documents: [document, ...(property.documents ?? [])],
          activities: [
            activity('Document uploaded', `${document.name} was added to the property file.`),
            ...(property.activities ?? []),
          ],
          updatedAt: timestamp(),
        };
        set({ properties: get().properties.map((item) => (item.id === propertyId ? next : item)) });
        return true;
      },
      removeDocument(propertyId, documentId) {
        const property = get().getPropertyById(propertyId);
        if (!property) return false;
        const next = {
          ...property,
          documents: (property.documents ?? []).filter((document) => document.id !== documentId),
          updatedAt: timestamp(),
        };
        set({ properties: get().properties.map((item) => (item.id === propertyId ? next : item)) });
        return true;
      },
      applyRoomOccupancyDelta(id, delta) {
        const property = get().getPropertyById(id);
        if (!property) return false;
        const occupiedBeds = Math.max(
          0,
          Math.min(Number(property.totalBeds) || 0, (Number(property.occupiedBeds) || 0) + delta),
        );
        const next = {
          ...property,
          occupiedBeds,
          availableBeds: Math.max(0, (Number(property.totalBeds) || 0) - occupiedBeds),
          occupancyRate: property.totalBeds ? (occupiedBeds / property.totalBeds) * 100 : 0,
          updatedAt: timestamp(),
        };
        set({ properties: get().properties.map((item) => (item.id === id ? next : item)) });
        return true;
      },
      getPropertyById(id) {
        return get().properties.find((property) => property.id === id);
      },
    }),
    {
      name: 'pg-hostel:properties-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ properties: state.properties }),
      version: 1,
    },
  ),
);
