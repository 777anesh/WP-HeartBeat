"use client";

import { createContext, useContext } from "react";

type OrgContextValue = {
  supportEmail: string | null;
  isAdmin: boolean;
};

const OrgContext = createContext<OrgContextValue>({
  supportEmail: null,
  isAdmin: false,
});

export function OrgProvider({
  children,
  supportEmail,
  isAdmin,
}: {
  children: React.ReactNode;
  supportEmail: string | null;
  isAdmin: boolean;
}) {
  return (
    <OrgContext.Provider value={{ supportEmail, isAdmin }}>
      {children}
    </OrgContext.Provider>
  );
}

export function useOrg() {
  return useContext(OrgContext);
}
