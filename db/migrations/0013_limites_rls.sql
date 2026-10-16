-- Límites de intentos: solo el servidor (propietario) lee y escribe. Sin políticas = nadie más.
ALTER TABLE "rate_limits" ENABLE ROW LEVEL SECURITY;
