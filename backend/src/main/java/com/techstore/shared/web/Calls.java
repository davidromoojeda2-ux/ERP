package com.techstore.shared.web;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * El primer puerto de entrada que llama una operación. Con él, el servidor revisa el permiso del puerto antes de leer
 * la solicitud (docs/02 §3.2). Aquí nunca se escribe el permiso.
 */
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface Calls {

    /** La interfaz del puerto. */
    Class<?> value();

    /** El método del puerto; sobra si tiene uno solo. */
    String method() default "";
}
