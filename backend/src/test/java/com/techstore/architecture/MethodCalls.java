package com.techstore.architecture;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;
import org.springframework.asm.ClassReader;
import org.springframework.asm.ClassVisitor;
import org.springframework.asm.Handle;
import org.springframework.asm.MethodVisitor;
import org.springframework.asm.Opcodes;
import org.springframework.asm.SpringAsmInfo;
import org.springframework.asm.Type;

/**
 * Lo que llama un método en el orden en que se ejecuta: en {@code b(a())}, primero {@code a}. ArchUnit solo da el
 * número de línea, que no alcanza para eso.
 */
final class MethodCalls {

    /** Un método, con los nombres internos de Java. */
    record Call(String owner, String name, String descriptor, boolean onInterface) {

        static Call to(Method method) {
            return new Call(
                    Type.getInternalName(method.getDeclaringClass()),
                    method.getName(),
                    Type.getMethodDescriptor(method),
                    method.getDeclaringClass().isInterface());
        }
    }

    private MethodCalls() {}

    /** Las funciones y referencias a métodos cuentan donde se escriben. */
    static List<Call> inOrder(Call method) {
        Reader reader = new Reader(method);
        try (InputStream code = MethodCalls.class.getResourceAsStream("/" + method.owner() + ".class")) {
            new ClassReader(code).accept(reader, ClassReader.SKIP_DEBUG | ClassReader.SKIP_FRAMES);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        if (reader.found) {
            return reader.calls;
        }
        // Lo hereda: el código está en la clase de la que viene
        return inOrder(new Call(reader.parent, method.name(), method.descriptor(), method.onInterface()));
    }

    private static final class Reader extends ClassVisitor {

        private final Call method;
        private final List<Call> calls = new ArrayList<>();
        private String parent;
        private boolean found;

        Reader(Call method) {
            super(SpringAsmInfo.ASM_VERSION);
            this.method = method;
        }

        @Override
        public void visit(
                int version, int access, String name, String signature, String superName, String[] interfaces) {
            parent = superName;
        }

        @Override
        public MethodVisitor visitMethod(
                int access, String name, String descriptor, String signature, String[] exceptions) {
            boolean wanted = name.equals(method.name()) && descriptor.equals(method.descriptor());
            if (!wanted) {
                return null;
            }
            if ((access & Opcodes.ACC_ABSTRACT) != 0) {
                throw new IllegalStateException("Sin código que seguir: " + method);
            }
            found = true;
            return new Body(calls);
        }
    }

    private static final class Body extends MethodVisitor {

        private final List<Call> calls;

        Body(List<Call> calls) {
            super(SpringAsmInfo.ASM_VERSION);
            this.calls = calls;
        }

        @Override
        public void visitMethodInsn(int opcode, String owner, String name, String descriptor, boolean onInterface) {
            calls.add(new Call(owner, name, descriptor, opcode == Opcodes.INVOKEINTERFACE));
        }

        @Override
        public void visitInvokeDynamicInsn(String name, String descriptor, Handle factory, Object... arguments) {
            for (Object argument : arguments) {
                if (argument instanceof Handle handle) {
                    calls.add(new Call(handle.getOwner(), handle.getName(), handle.getDesc(), handle.isInterface()));
                }
            }
        }
    }
}
