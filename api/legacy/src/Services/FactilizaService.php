<?php
// backend/src/Services/FactilizaService.php
namespace App\Services;

class FactilizaService
{
    private string $apiUrl;
    private string $apiKey;

    public function __construct()
    {
        $this->apiUrl = $_ENV['FACTILIZA_API_URL'] ?? 'https://api.factiliza.com/v1';
        $this->apiKey = $_ENV['FACTILIZA_API_KEY'] ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIzOTk1OCIsImh0dHA6Ly9zY2hlbWFzLm1pY3Jvc29mdC5jb20vd3MvMjAwOC8wNi9pZGVudGl0eS9jbGFpbXMvcm9sZSI6ImNvbnN1bHRvciJ9.htaO8ZoqZITieZ8bG2gu8nueF45xjn6DIvoiK954JeA';
    }

    /**
     * Consulta información de un DNI
     * @param string $dni El DNI a consultar
     * @return array|null Los datos del DNI o null si hay error
     */
    public function consultarDni(string $dni): ?array
    {
        if (empty($dni) || strlen($dni) !== 8) {
            return null;
        }

        $url = "{$this->apiUrl}/dni/info/{$dni}";
        
        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => [
                'Authorization: Bearer ' . $this->apiKey,
                'Content-Type: application/json',
                'Accept: application/json'
            ],
            CURLOPT_TIMEOUT => 10,
            CURLOPT_SSL_VERIFYPEER => true
        ]);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);

        if ($error) {
            error_log("Factiliza API Error: {$error}");
            return null;
        }

        if ($httpCode !== 200) {
            error_log("Factiliza API HTTP Error: {$httpCode}");
            return null;
        }

        $data = json_decode($response, true);

        if (!$data || !isset($data['success']) || !$data['success']) {
            error_log("Factiliza API Response Error: " . print_r($data, true));
            return null;
        }

        return $data['data'] ?? null;
    }

    /**
     * Consulta información de un RUC
     * @param string $ruc El RUC a consultar
     * @return array|null Los datos del RUC o null si hay error
     */
    public function consultarRuc(string $ruc): ?array
    {
        if (empty($ruc) || strlen($ruc) !== 11) {
            return null;
        }

        $url = "{$this->apiUrl}/ruc/info/{$ruc}";
        
        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => [
                'Authorization: Bearer ' . $this->apiKey,
                'Content-Type: application/json',
                'Accept: application/json'
            ],
            CURLOPT_TIMEOUT => 10,
            CURLOPT_SSL_VERIFYPEER => true
        ]);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);

        if ($error) {
            error_log("Factiliza API Error: {$error}");
            return null;
        }

        if ($httpCode !== 200) {
            error_log("Factiliza API HTTP Error: {$httpCode}");
            return null;
        }

        $data = json_decode($response, true);

        if (!$data || !isset($data['success']) || !$data['success']) {
            error_log("Factiliza API Response Error: " . print_r($data, true));
            return null;
        }

        return $data['data'] ?? null;
    }
}
