import { useEffect } from "react";
import { useLocation } from "wouter";

export default function Terms() {
  const [, setLocation] = useLocation();
  
  useEffect(() => {
    setLocation("/legal-terms");
  }, [setLocation]);

  return null;
}
