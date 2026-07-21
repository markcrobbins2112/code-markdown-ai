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
Local $iCopiedCount = 0
Local $iSkippedCount = 0

; 3. Perform file-by-file copy and note collisions inline
For $i = 0 To 1
    Local $sCurrentSrc = $aSrcDirs[$i]
    Local $sCurrentDst = $aDstDirs[$i]
    
    If FileExists($sCurrentSrc) Then
        ; Ensure target directory structure exists before inspecting files
        If Not FileExists($sCurrentDst) Then DirCreate($sCurrentDst)
        
        Local $hSearch = FileFindFirstFile($sCurrentSrc & "\*.*")
        If $hSearch <> -1 Then
            While 1
                Local $sFile = FileFindNextFile($hSearch)
                If @error Then ExitLoop
                
                ; Skip directories, verify files only
                If StringInStr(FileGetAttrib($sCurrentSrc & "\" & $sFile), "D") Then ContinueLoop
                
                Local $sFullSrcPath = $sCurrentSrc & "\" & $sFile
                Local $sFullDstPath = $sCurrentDst & "\" & $sFile
                
                ; Check for collision inline
                If FileExists($sFullDstPath) Then
                    ; Note the collision, do NOT copy, proceed to next file
                    $sCollisionList &= $sFullDstPath & @CRLF
                    $iSkippedCount += 1
                Else
                    ; Safe to copy since destination is clear
                    If FileCopy($sFullSrcPath, $sFullDstPath, $FC_NOOVERWRITE) Then
                        $iCopiedCount += 1
                    EndIf
                EndIf
            WEnd
            FileClose($hSearch)
        EndIf
    EndIf
Next

; 4. Final summary notification report
If $sCollisionList <> "" Then
    ClipPut(StringTrimRight($sCollisionList, 2)) ; Strip trailing CRLF and drop to Clipboard
    MsgBox($MB_ICONWARNING, "Process Finished with Skipped Files", _
        "Copy completed with skipped items!" & @CRLF & @CRLF & _
        "Successfully Copied: " & $iCopiedCount & " files." & @CRLF & _
        "Skipped (Already Existed): " & $iSkippedCount & " files." & @CRLF & @CRLF & _
        "The list of skipped conflicting files has been copied to your clipboard.")
    Exit 3
Else
    MsgBox($MB_ICONINFORMATION, "Success", "All " & $iCopiedCount & " files copied successfully with zero collisions.")
EndIf

Exit 0
