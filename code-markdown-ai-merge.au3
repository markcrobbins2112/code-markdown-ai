#Region ;**** Directives created by AutoIt3Wrapper_GUI ****
#AutoIt3Wrapper_Change2NoAdmin=n ; Run with standard privileges unless your working directory requires Admin
#EndRegion ;**** Directives created by AutoIt3Wrapper_GUI ****

#include <MsgBoxConstants.au3>
#include <FileConstants.au3>
#include <Array.au3>

; 1. Parse and validate parameters
If $CmdLine[0] < 1 Then
    MsgBox($MB_ICONERROR, "Error", "No source parameter folder name was passed to the script.")
    Exit 1
EndIf

Local $sParam1 = $CmdLine[1]
Local $sBaseSrcDir = "C:\_o\__\code-markdown-ai\templates\" & $sParam1
Local $sWorkingDir = @WorkingDir

; Ensure source folder structurally exists
If Not FileExists($sBaseSrcDir) Then
    MsgBox($MB_ICONERROR, "Error", "Source repository directory does not exist:" & @CRLF & $sBaseSrcDir)
    Exit 2
EndIf

; 2. Define operational arrays for structural loops
Local $aSrcDirs[2] = [$sBaseSrcDir, $sBaseSrcDir & "\AIMD"]
Local $aDstDirs[2] = [$sWorkingDir, $sWorkingDir & "\AIMD"]
Local $sCollisionList = ""

; 3. First Pass: Check all source files for collisions across target folders
For $i = 0 To 1
    Local $sCurrentSrc = $aSrcDirs[$i]
    Local $sCurrentDst = $aDstDirs[$i]
    
    If FileExists($sCurrentSrc) Then
        Local $hSearch = FileFindFirstFile($sCurrentSrc & "\*.*")
        If $hSearch <> -1 Then
            While 1
                Local $sFile = FileFindNextFile($hSearch)
                If @error Then ExitLoop
                
                ; Skip directories, verify files only
                If StringInStr(FileGetAttrib($sCurrentSrc & "\" & $sFile), "D") Then ContinueLoop
                
                ; If file exists at destination, flag as collision mapping
                If FileExists($sCurrentDst & "\" & $sFile) Then
                    $sCollisionList &= $sCurrentDst & "\" & $sFile & @CRLF
                EndIf
            WEnd
            FileClose($hSearch)
        EndIf
    EndIf
Next

; 4. Intercept process loop if collisions are discovered
If $sCollisionList <> "" Then
    ClipPut(StringTrimRight($sCollisionList, 2)) ; Strip trailing CRLF and drop to Clipboard
    MsgBox($MB_ICONWARNING, "Collisions Detected", _
        "Merge stopped! File collisions were detected in the target workspace." & @CRLF & @CRLF & _
        "The list of conflicting files has been copied to your clipboard." & @CRLF & _
        "No files have been modified or overwritten.")
    Exit 3
EndIf

; 5. Second Pass: Perform safe copy operations since no collisions exist
For $i = 0 To 1
    Local $sCurrentSrc = $aSrcDirs[$i]
    Local $sCurrentDst = $aDstDirs[$i]
    
    If FileExists($sCurrentSrc) Then
        ; Ensure target AIMD folder path exists before pushing files into it
        If Not FileExists($sCurrentDst) Then DirCreate($sCurrentDst)
        
        ; Copy command: FC_NOOVERWRITE (8) ensures data safety
        FileCopy($sCurrentSrc & "\*.*", $sCurrentDst & "\*.*", $FC_NOOVERWRITE)
    EndIf
Next

Exit 0
