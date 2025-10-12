import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Papa from "papaparse";
import * as XLSX from 'xlsx';
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface CSVUploadProps {
  type: "contacts" | "companies" | "deals";
  onSuccess?: () => void;
}

interface ParsedRow {
  [key: string]: string;
}

export function CSVUpload({ type, onSuccess }: CSVUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<ParsedRow[]>([]);
  const [error, setError] = useState<string>("");
  const { toast } = useToast();

  const uploadMutation = useMutation({
    mutationFn: async (data: ParsedRow[]) => {
      return await apiRequest("POST", `/api/${type}/import`, { data });
    },
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: [`/api/${type}`] });
      setFile(null);
      setPreviewData([]);
      
      if (response?.success !== undefined) {
        if (response.success === 0 && response.failed > 0) {
          // All imports failed
          toast({
            title: "Import Failed",
            description: `Failed to import ${response.failed} ${type}. Please check the data format and try again.`,
            variant: "destructive"
          });
        } else if (response.success > 0 && response.failed > 0) {
          // Partial success
          toast({
            title: "Import Partially Complete",
            description: `Successfully imported ${response.success} ${type}, ${response.failed} failed`,
          });
          onSuccess?.();
        } else if (response.success > 0) {
          // Full success
          toast({
            title: "Import Complete",
            description: `Successfully imported ${response.success} ${type}`,
          });
          onSuccess?.();
        }
      }
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setError("");

    const fileExtension = selectedFile.name.split('.').pop()?.toLowerCase();

    if (fileExtension === 'csv') {
      // Parse CSV files with Papa Parse
      Papa.parse(selectedFile, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (results.errors.length > 0) {
            setError(`CSV parsing error: ${results.errors[0].message}`);
            return;
          }
          setPreviewData(results.data as ParsedRow[]);
        },
        error: (error) => {
          setError(`Failed to parse CSV: ${error.message}`);
        },
      });
    } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      // Parse Excel files with SheetJS
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = event.target?.result;
          const workbook = XLSX.read(data, { type: 'binary' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
          
          // Convert to object array with headers
          const headers = jsonData[0] as string[];
          const rows = jsonData.slice(1) as any[][];
          const parsedData = rows
            .filter(row => row.some(cell => cell !== undefined && cell !== ''))
            .map(row => {
              const obj: ParsedRow = {};
              headers.forEach((header, index) => {
                obj[header] = row[index]?.toString() || '';
              });
              return obj;
            });
          
          setPreviewData(parsedData);
        } catch (error: any) {
          setError(`Failed to parse Excel file: ${error.message}`);
        }
      };
      reader.onerror = () => {
        setError('Failed to read Excel file');
      };
      reader.readAsBinaryString(selectedFile);
    } else {
      setError('Unsupported file format. Please upload a CSV or Excel file.');
    }
  };

  const handleUpload = () => {
    if (previewData.length === 0) {
      setError("No data to upload");
      return;
    }
    uploadMutation.mutate(previewData);
  };

  const getExpectedColumns = () => {
    switch (type) {
      case "contacts":
        return ["name", "email", "phone", "company", "source"];
      case "companies":
        return ["name", "website", "industry", "size"];
      case "deals":
        return ["name", "value", "stage", "source", "contactName"];
      default:
        return [];
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5" />
          Import from CSV/Excel
        </CardTitle>
        <CardDescription>
          Upload a CSV or Excel file to bulk import {type}. Expected columns: {getExpectedColumns().join(", ")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
            id={`csv-upload-${type}`}
            data-testid={`input-csv-upload-${type}`}
          />
          <label htmlFor={`csv-upload-${type}`}>
            <Button variant="outline" asChild data-testid={`button-select-file-${type}`}>
              <span className="cursor-pointer flex items-center gap-2">
                <Upload className="h-4 w-4" />
                Select File
              </span>
            </Button>
          </label>
          {file && (
            <span className="text-sm text-muted-foreground">
              {file.name} ({previewData.length} rows)
            </span>
          )}
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}


        {previewData.length > 0 && (
          <>
            <div className="border rounded-md p-4 max-h-60 overflow-auto">
              <p className="text-sm font-medium mb-2">Preview (first 5 rows):</p>
              <pre className="text-xs">
                {JSON.stringify(previewData.slice(0, 5), null, 2)}
              </pre>
            </div>
            <Button 
              onClick={handleUpload} 
              disabled={uploadMutation.isPending}
              data-testid={`button-upload-${type}`}
            >
              {uploadMutation.isPending ? "Uploading..." : `Import ${previewData.length} ${type}`}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
